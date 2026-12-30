"""CallShield training server. All imported clips and shared cases are in RAM only."""
import os, io, json, secrets, threading, time, math, re, webbrowser
from email.parser import BytesParser
from email.policy import default
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
ROOT=Path(__file__).resolve().parent
WEB=ROOT/'app/src/main/assets'
PORT=8765
DESK_PASSWORD=secrets.token_urlsafe(12)
clips={}; cases={}; files={}; sessions=set()
lock=threading.Lock()
model=None
def engine():
    global model
    from faster_whisper import WhisperModel
    if model is None:
        model=WhisperModel(os.environ.get('CS_MODEL','base'),device='cpu',compute_type='int8',cpu_threads=4,download_root=str(ROOT/'runtime/models'))
    return model
def transcript(data,lang,manual):
    if manual.strip():
        rows=[]
        for l in manual.strip().splitlines():
            if not l.strip():continue
            t,text=l.split(maxsplit=1)
            t=float(t)
            if not math.isfinite(t) or t<0 or (rows and t<rows[-1]['t']):raise ValueError()
            rows.append(dict(t=t,text=text))
        return rows,lang,'Timed transcript'
    with lock:
        segments,info=engine().transcribe(io.BytesIO(data),language=None if lang=='auto' else lang,beam_size=2,word_timestamps=True,condition_on_previous_text=False)
        rows=[]
        for s in segments:
            words=[]
            for w in s.words or []:
                words.append(w.word)
                if len(words)>=10 or w.word.endswith(('.','?','!','।')):
                    rows.append(dict(t=round(w.end,2),text=''.join(words).strip()))
                    words=[]
            if words or not s.words: rows.append(dict(t=round(s.end,2),text=''.join(words).strip() or s.text.strip()))
        return rows,info.language,'Whisper · AI transcript'
class Handler(BaseHTTPRequestHandler):
    def out(self,value,status=200,mime='application/json'):
        if not isinstance(value,bytes):value=json.dumps(value,ensure_ascii=False,allow_nan=False).encode()
        self.send_response(status)
        self.send_header('Content-Type',mime)
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; frame-ancestors 'none'")
        self.send_header('Content-Length',str(len(value)))
        self.end_headers();self.wfile.write(value)
    def do_GET(self):
        if self.headers.get('Host') not in ('127.0.0.1:8765','localhost:8765'):return self.out({},403)
        f=self.path.lstrip('/') or 'index.html'
        if f in ['index.html','style.css','engine.js','app.js','cues.js']:
            return self.out((WEB/f).read_bytes(),200,{'html':'text/html; charset=utf-8','js':'application/javascript; charset=utf-8','css':'text/css','mp3':'audio/mpeg'}[f.split('.')[-1]])
        if self.headers.get('X-CallShield')!='demo':return self.out({},403)
        if f=='api/clips':return self.out(list(clips.values()))
        if f=='api/cases' and self.headers.get('Authorization') in sessions:return self.out(list(cases.values()))
        if f in files:
            data,mime=files[f]
            return self.out(data,200,mime)
        self.out({},404)
    def do_POST(self):
        if self.headers.get('Host') not in ('127.0.0.1:8765','localhost:8765') or self.headers.get('X-CallShield')!='demo':return self.out({},403)
        try:
            n=int(self.headers.get('Content-Length',0))
            if n<=0 or n>26*1024*1024:return self.out({'error':'File too large'},413)
            raw=self.rfile.read(n)
            if self.path=='/api/upload':
                msg=BytesParser(policy=default).parsebytes(('Content-Type: '+self.headers['Content-Type']+'\r\n\r\n').encode()+raw)
                parts={p.get_param('name',header='content-disposition'):p for p in msg.iter_parts()}
                p=parts['audio'];data=p.get_payload(decode=True)
                title=Path(p.get_filename() or 'clip.mp3').name
                ext=Path(title).suffix.lower()
                mime={'.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.m4a':'audio/mp4','.mp4':'audio/mp4'}.get(ext)
                if not mime or not data or len(data)>25*1024*1024:return self.out({'error':'Use MP3, MP4, WAV, OGG or M4A under 25 MB.'},400)
                if len(clips)>=10:return self.out({'error':'Restart the server to clear the ten imported clips.'},400)
                lang=parts['lang'].get_payload(decode=True).decode()
                manual=parts['manual'].get_payload(decode=True).decode()
                try:rows,lang,kind=transcript(data,lang,manual)
                except ImportError:return self.out({'error':'Run SetupAI.cmd on your laptop, restart Run.cmd or add a timed transcript.'},400)
                except Exception as e:
                    print('Transcription error:',e)
                    return self.out({'error':'Check phrase times or audio. For AI, check the laptop console and model download.'},400)
                if not rows or len(rows)>1000:return self.out({'error':'No speech found or clip too long. Try a shorter, clearer recording.'},400)
                if not manual.strip() and os.getenv('CS_QWEN')=='1':
                    try:
                        from knowledge import assess
                        assess(rows)
                        kind+=' + Qwen (up to 120 phrases)'
                    except Exception as err:
                        print('Qwen unavailable:',err)
                        for row in rows:row.pop('signal',None)
                        kind+=' + rules only'
                src='api/audio/'+secrets.token_hex(12)
                files[src]=(data,mime)
                clips[src]=dict(title=title,lang=lang,rows=rows,kind=kind,src='/'+src)
                return self.out({'ok':True})
            d=json.loads(raw)
            if self.path=='/api/reason':
                if not os.getenv('CS_QWEN')=='1':return self.out({'error':'Start the AI launcher to enable Qwen.'},409)
                if not isinstance(d,list) or not 0<len(d)<=120: return self.out({'error':'Select up to 120 phrases.'},400)
                reviewed=[{'t':float(r['t']),'text':str(r['text'])[:600]} for r in d]
                from knowledge import assess
                try:
                    with lock:assess(reviewed)
                except Exception as err:
                    print(err)
                    return self.out({'error':'Check Ollama and the configured Qwen model on the laptop.'},503)
                return self.out(reviewed)
            if self.path=='/api/login' and d=={'user':'police','password':DESK_PASSWORD}:
                token=secrets.token_hex(24);sessions.add(token);return self.out({'token':token})
            if self.path=='/api/clear' and self.headers.get('Authorization') in sessions:
                cases.clear();return self.out({})
            if self.path=='/api/report' and re.fullmatch('CS-[A-Z0-9]{5,20}',d['id']) and isinstance(d['rows'],list) and isinstance(d['hits'],list):
                if d['updated']>=cases.get(d['id'],{}).get('updated',0):cases[d['id']]=d
                if len(cases)>100:cases.pop(next(iter(cases)))
                return self.out({'ok':True})
            self.out({},403)
        except (BrokenPipeError,ConnectionResetError):pass
        except Exception as e:
            print('Request error:',e);self.out({'error':'Invalid request'},400)
if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',PORT),Handler)
    url='http://127.0.0.1:8765/'
    print('CallShield demo running at',url,'  Ctrl+C to stop.')
    print('Training desk username: police | Session password:',DESK_PASSWORD)
    if os.name=='nt':webbrowser.open(url)
    server.serve_forever()
