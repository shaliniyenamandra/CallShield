const $=s=>document.querySelector(s),main=$('main'),modal=$('dialog'),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),clock=t=>[Math.floor(t/60),Math.floor(t%60)].map(v=>('0'+v).slice(-2)).join(':');
const paths={shield:'M12 2 3 5v6q0 7 9 11 9-4 9-11V5Z M8 12l3 3 5-6',user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2q0-6 8-6t8 6v2',play:'M7 4v16l13-8Z',pause:'M8 5v14M16 5v14',end:'M2 16v-4Q12 3 22 12v4l-5 1-1-4q-4-2-8 0l-1 4Z',flag:'M5 22V3h14l-3 5 3 5H5',back:'M20 12H4m7-7-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',wave:'M2 10v4m4-8v12m4-16v20m4-15v10m4-12v14m4-9v4',up:'M12 16V3m-6 6 6-6 6 6M3 15v6h18v-6',check:'M5 12l5 5L20 6',alert:'M12 2 1 21h22ZM12 9v5m0 3v.1'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>',brand='<div class="brand">'+icon('shield')+'CallShield</div>';
let offlineClips=[];let page='',online=false,items=[],record,track,player,rows=[],last=0,token='',timeout,polled='',local=JSON.parse(localStorage.events||'{}'),syncing=false;
function toast(t){$('#toast').textContent=t;clearTimeout(timeout);timeout=setTimeout(()=>$('#toast').textContent='',3500)}
function show(p,html){delete main.dataset.risk;page=p;modal.close();main.className=p;main.innerHTML=html;scrollTo(0,0)}
function pop(html){modal.innerHTML='<button class="close" onclick="modal.close()">×</button>'+html;if(!modal.open)modal.showModal()}
async function api(){throw Error('Offline browser workspace')}
function login(){token='';show('login',brand+'<div class="art"><span>'+icon('shield')+'</span></div><section><small>SAFETY ASSISTANT</small><h1>Spot a scam call</h1><p>Identify threats and payment pressure in a recording.</p><button class="primary" onclick="home()">'+icon('user')+' Check a recording '+icon('next')+'</button><button class="light" onclick="auth()">'+icon('shield')+' Incident desk</button><button class="light" onclick="demoHome()">Try demo audio · no upload</button><button class="link" onclick="tryText()">Try a sample transcript</button><footer>Private demo · Reports stay in this browser</footer></section>')}
function auth(){local=JSON.parse(localStorage.events||'{}');dashboard()}
const resetButton='<button class="reset" onclick="resetSession()">↺ Reset</button>';
function resetSession(){
 const playing=page==='call' && player && !player.paused;
 if(playing)player.pause();
 if(!confirm('Reset this session? This stops analysis and removes recordings and transcripts from this tab. Saved incident reports, demo details and trusted contacts stay in this browser.')){
  if(playing)player.play().catch(()=>toast('Tap Play to resume'));
  if(page==='call'&&player)btn();
  return;
 }
 if(page==='call'&&player){
  player.pause();
  player.ontimeupdate=player.onended=player.onerror=null;
  if(local[record.id]){
   record.state='Stopped by reset';
   save();
  }
  if(player.src.startsWith('blob:'))URL.revokeObjectURL(player.src);
  player.removeAttribute('src');
  player.load();
 }
 // Unload the speech runtime and any pending imports together.
 sessionStorage.setItem('callshield.reset','1');
 location.reload();
}
function roleHeader(action='login()'){return '<header>'+brand+'<button onclick="'+action+'">'+icon('back')+' Roles</button>'+resetButton+'</header>'}
function home(){
 show('home',roleHeader()+'<div class="hero"><small>CALL SIMULATOR</small><h1>Spot the signs</h1><div>Add a call to review its warning signs.</div>'+icon('shield')+'</div><div id="list"></div><button class="primary" onclick="upload()">'+icon('up')+' Add recording</button>'+(window.Device?'<button class="light" onclick="Device.overlay()">'+icon('shield')+' Floating shield · On / Off</button>':'')+'<button class="link" onclick="demoHome()">Try demo audio</button><button class="link" onclick="guide()">Safety guidance &amp; sources</button><button class="link" onclick="contact()">'+icon('user')+' '+(localStorage.family?'Edit':'Set')+' trusted contact</button><button class="link" onclick="profile()">Demo identity &amp; caller ID</button><footer id="status"></footer><p class="note">The incident desk is visible to anyone using this browser profile. Use anonymised examples.</p>');refresh()
}
async function refresh(){
 let extra=[];online=false
 if(page!=='home')return;
 items=offlineClips.concat(extra);
 $('#list').innerHTML=items.map((x,i)=>'<button class="row" onclick="start('+i+')"><b>'+icon('wave')+'</b><div>'+esc(x.title)+'<span>'+esc(x.kind)+'</span></div>'+icon('play')+'</button>'+(i>=0?'<button class="link" onclick="review('+i+')">Review transcript</button>'+(online?'<button class="light" onclick="reason('+i+',this)">Analyse with local Qwen</button>':'')+'':'')).join('');
 $('#status').textContent=online?'● Browser ready':'On this device · Dashboard saved locally';
 
}
// Built-in, fictional recordings with phrase-end timings from the actual WAV files.
function demoHome(){
 show('demo',roleHeader()+'<section><small>QUICK DEMO · NO UPLOAD</small><h1>Test CallShield</h1><p>Play a fictional recording to watch the detector respond in real time. The built-in samples use aligned transcripts, not live speech recognition.</p>'+
 demoSamples.map((x,i)=>'<button class="row" onclick="playDemo('+i+')"><b>'+icon('wave')+'</b><div>'+esc(x.title)+'<span>'+Math.round(x.duration)+' seconds · '+(x.expected?'Expected critical risk':'Expected no warning')+'</span></div>'+icon('play')+'</button><a class="link" href="'+esc(x.src)+'" download>Download sample WAV</a>').join('')+
 '<button class="primary" onclick="demoSelfTest()">Run detector self-test</button><div id="demo-results" aria-live="polite"></div><button class="link" onclick="home()">Check your own recording</button><button class="link" onclick="tryText()">Try multilingual transcript lab</button></section>');
}
function playDemo(i){items=[...demoSamples];start(i)}
function demoSelfTest(){
 const tests=demoSamples.map(x=>({name:x.title,actual:detect(x.rows).level,expected:x.expected}));
 tests.push({name:'Hindi payment request',actual:detect([{text:'अभी पैसे भेजो'}]).level,expected:3},{name:'Telugu payment request',actual:detect([{text:'వెంటనే మూడు లక్షలు పంపండి'}]).level,expected:3});
 $('#demo-results').innerHTML='<h2>'+tests.filter(x=>x.actual===x.expected).length+' / '+tests.length+' tests passed</h2>'+tests.map(x=>'<p><strong>'+esc(x.name)+'</strong> · '+(x.actual===x.expected?'PASS':'FAIL')+' (risk '+x.actual+', expected '+x.expected+')</p>').join('')+'<p>These checks evaluate the rule engine, not Whisper accuracy.</p>';
}
function profile(){pop('<h2>Demo details</h2><p>Use a fictional alias and caller number. These labels appear in incident reports. No phone number is captured from the device.</p><input id="alias" maxlength="35" placeholder="Demo alias" value="'+esc(localStorage.alias)+'"><input id="caller" maxlength="30" placeholder="Caller label or masked number" value="'+esc(localStorage.caller)+'"><button class="primary" onclick="storeProfile()">Save</button>')}
function storeProfile(){localStorage.alias=$('#alias').value.trim();localStorage.caller=$('#caller').value.trim();modal.close()}
function contact(){pop('<h2>Trusted contact</h2><p>Prepare an SMS for someone you trust. You review and send it.</p><input type="tel" placeholder="+91 mobile number" id="tel" value="'+esc(localStorage.family)+'"><button class="primary" onclick="saveContact()">Save contact</button>')}
function saveContact(){let n=$('#tel').value.replace(/[ -]/g,'');if(n&&!/^\+?\d{7,15}$/.test(n))return toast('Check the mobile number');localStorage.family=n;home()}
function upload(){
 pop('<h2>Add recording</h2><p>Select an MP3, MP4, M4A, WAV or OGG under 25 MB. '+(online?'Prepared files use local notes. Other files go to the laptop for transcription.':'Reviewed files use timed notes. For other files, enter a transcript or run Whisper locally in this browser. First use downloads the speech model.')+'</p><input type="file" id="file" accept="audio/*,video/mp4"><select id="lang"><option value="te">Telugu / mixed</option><option value="en">English</option><option value="hi">Hindi</option><option value="auto">Auto detect</option></select><label><input style="width:auto;display:inline" type="checkbox" id="force"> Ignore reviewed notes and use Whisper</label><details '+''+'><summary>Timed transcript</summary><p>Add one line per phrase. Start each with its end time in seconds.</p><textarea id="manual" placeholder="4.5 Hello there.&#10;9.2 Good morning."></textarea></details><button class="primary" id="submit" onclick="sendFile()">Prepare call</button><p id="msg"></p>'+resetButton)
}
async function sendFile(){
 let f=$('#file').files[0],m=$('#msg'),b=$('#submit'),manual=$('#manual').value.trim(),lang=$('#lang').value,force=$('#force').checked;if(!f||f.size>25*1024*1024){m.textContent='Pick a file up to 25 MB.';return}
 b.disabled=true;
 if(!manual && crypto.subtle && !force){
 let key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');
 if(!m.isConnected||!modal.open)return;
 if(cues[key]){offlineClips.push({...cues[key],title:f.name,kind:'Reviewed notes · time coded',file:f});home();toast('Matched reviewed audio · timed summaries');return}
 }
 if(!manual){
  b.disabled=true;
  try{let clip=await localSpeech(f,lang,m);if(!m.isConnected||!modal.open)return;offlineClips.push(clip);if(modal.open&&m.isConnected){home();toast('Transcribed on this device')}else if(page==='home')refresh()}
  catch(e){m.textContent='Could not transcribe. '+e.message+' Add timed text or try a short MP3.';b.disabled=false}return
 }
 if(!online){
   try{
    let times=manual.split(/\r?\n/).filter(x=>x.trim()).map(line=>{let [t,...text]=line.trim().split(/\s+/);return {t:Number(t),text:text.join(' ')}});
    if(!times.length||times.some((r,i)=>!Number.isFinite(r.t)||r.t<0||!r.text||(i&&r.t<times[i-1].t)))throw Error();
    offlineClips.push({title:f.name,kind:'Timed transcript · This session',lang,file:f,rows:times});home();return
   }catch{m.textContent='Enter the end time and phrase on each line, in order.';b.disabled=false;return}
 }
}
function start(i){
 track=items[i];rows=[];last=0;record={id:'CS-'+Date.now().toString(36).toUpperCase(),start:Date.now(),title:track.title,lang:track.lang,source:track.kind,state:'Playing',manual:false,alias:localStorage.alias||'Guest',caller:localStorage.caller||'Unknown caller'};
 show('call','<header>'+brand+'<small>'+(track.kind.startsWith('Reviewed notes')?'TIMED NOTES':'PLAYBACK')+'</small>'+resetButton+'</header><div class="columns"><article><div class="avatar">'+icon('user')+'</div><h2 style="overflow-wrap:anywhere;max-width:100%">'+esc(record.caller)+'</h2><div id="time">00:00</div><div class="wave">'+Array.from({length:27},(_,i)=>'<i style="height:'+(7+24*Math.abs(Math.sin(i*1.7)*Math.sin(i/8)))+'px;animation-delay:-'+i*.17+'s"></i>').join('')+'</div><div id="caption">Preparing playback…</div><div id="advice" role="alert"></div></article><aside><small>'+icon('wave')+' ANALYSIS</small><strong id="risk">Listening</strong><div id="events"></div><div id="sent"></div></aside></div><div class="controls"><button onclick="toggle()" id="toggle">'+icon('pause')+'Pause</button><button onclick="report()">'+icon('flag')+'Report</button><button onclick="family()">'+icon('user')+'Family</button><button class="end" onclick="finish()">'+icon('end')+'Hang up</button></div>');
 player=new Audio();let p=player;
 p.ontimeupdate=()=>{if(page==='call'&&p===player)tick(p.currentTime)};p.onended=()=>{if(p===player)finish()};p.onerror=()=>{if(p===player){btn();toast('Playback failed. Try an MP3 or reconnect USB.')}};
 tick(0);if(track.id&&demoSamples.some(x=>x.id===track.id)){p.src=track.src;p.play().catch(()=>{if(page==='call'&&player===p){btn();toast('Tap Play to start audio')}});return;}(track.file?Promise.resolve(track.file):fetch(track.src,{headers:{'X-CallShield':'demo'}}).then(res=>{if(!res.ok)throw Error();return res.blob()})).then(blob=>{if(player!==p)return;p.src=URL.createObjectURL(blob);return p.play()}).catch(()=>{if(page==='call'&&player===p){btn();toast('Tap Play to start audio')}})
}
function btn(){$('#toggle').innerHTML=player.paused?icon('play')+'Play':icon('pause')+'Pause';main.classList.toggle('paused',player.paused)}
function toggle(){if(player.paused)player.play().catch(()=>toast('Audio unavailable'));else player.pause();btn()}
function tick(t){
 $('#time').textContent=clock(t);let heard=track.rows.filter(x=>x.t<=t);if(heard.length===rows.length&&t>0)return;
 rows=heard;let r=detect(rows);main.dataset.risk=r.level;$('.avatar').innerHTML=icon(r.level===3?'alert':'user');$('#caption').textContent=rows.length?rows[rows.length-1].text:'Listening for warning signs…';
 $('#risk').textContent=['Listening','Caution','Critical risk','Critical'][r.level];
 $('#events').innerHTML=r.hits.slice().reverse().map(h=>'<div><span>'+clock(h.t)+'</span>'+esc(h.name)+'</div>').join('')||'<p>Checking for threats and pressure</p>';
 $('#advice').innerHTML=r.level===3?'<b lang="te">ఇప్పుడే ఫోన్ పెట్టేయండి.<br>డబ్బులు పంపకండి.</b><span>Hang up now. Do not send money or share an OTP.</span>':r.level===2?'<b>జాగ్రత్తగా ఉండండి</b><span>Possible scam. Verify independently.</span>':'';
 if(r.money)$('#advice span').textContent='Payment demand detected. Hang up now.';
 if(r.level===3&&track.lang==='hi')$('#advice b').textContent='अभी कॉल काट दें। पैसे न भेजें।';
 if(r.hits.filter(h=>h.i===4).length>last){last=r.hits.filter(h=>h.i===4).length;try{if(window.Device)Device.buzz();else navigator.vibrate?.([300,120,400])}catch{}}
 if(r.privacy&&r.level<3)$('#advice').innerHTML='<b>బ్యాంకు వివరాలు చెప్పకండి.</b><span>बैंक की जानकारी न दें। Verify independently.</span>';
 if(r.arrest||r.level===3||record.manual||r.privacy)save()
}
function report(){record.manual=true;save();toast('Reported to incident desk')}
function family(){let msg='CallShield demo: I may be on a scam call. Please contact me now. '+record.id;
 if(window.Device)Device.sms(localStorage.family||'',msg);else pop('<h2>Alert family</h2><p>'+esc(msg)+'</p><a href="sms:'+esc(localStorage.family||'')+'?body='+encodeURIComponent(msg)+'">Open SMS app</a>')}
function save(){
 let r=detect(rows);Object.assign(record,{updated:Date.now(),elapsed:player.currentTime,amounts:[...new Set(rows.map(x=>x.text).join(' ').match(/(?:₹|INR|Rs\.?)\s*[0-9,]+|[0-9,]+\s*(?:rupees|lakh|రూపాయలు|వేలు|रुपये)/gi)||[])],rows,hits:r.hits,type:r.arrest?'Suspected digital arrest':r.money?'Payment risk':r.privacy?'Banking enquiry under pressure':r.level===3?'OTP risk':'Manual report'});
 local=JSON.parse(localStorage.events||'{}');
 local[record.id]=JSON.parse(JSON.stringify(record));while(Object.keys(local).length>30)delete local[Object.keys(local)[0]];
 try{localStorage.events=JSON.stringify(local)}catch{toast('Storage full. Export and clear old reports.')}
 if($('#sent'))$('#sent').textContent='Saved locally';
}
function finish(){if(page!=='call')return;player.pause();tick(player.currentTime);record.state='Ended';if(local[record.id])save();
 show('done',roleHeader()+'<section><small>CALL ENDED · '+clock(player.currentTime)+'</small><h1>'+esc(record.type||'Playback complete')+'</h1><p>'+(record.type?'Report saved to the local incident desk.':'No automatic report. A missed warning does not mean a call is safe.')+'</p><button class="primary" onclick="'+(track.id?'demoHome()':'home()')+'">'+(track.id?'Back to demo audio':'Back to recordings')+'</button><button class="light" onclick="family()">Alert family</button>'+(record.type?'<button class="link" onclick="detail(local[record.id])">View incident</button>':'')+'</section>');player.ontimeupdate=player.onended=player.onerror=null;if(player.src.startsWith('blob:'))URL.revokeObjectURL(player.src);player.removeAttribute('src');player.load();player=null}
let cases=[];
function dashboard(){polled='';show('desk',roleHeader()+'<section><small>LOCAL DEMO</small><h1>Incident desk</h1><p id="feed">Checking connection…</p><div id="cases"></div><button class="link" onclick="clearDesk()">Clear demo history</button></section>');poll()}
async function poll(){if(page!=='desk')return;
 local=JSON.parse(localStorage.events||'{}');let all={...local},state='Local reports only';
 if(token)try{let shared=await api('cases');for(let c of shared)if(!all[c.id]||all[c.id].updated<c.updated)all[c.id]=c;state='● Live · Laptop connected'}catch{state='Disconnected · Sign in again'}
 if(page!=='desk')return;
 cases=Object.values(all).sort((a,b)=>b.updated-a.updated);
 $('#feed').textContent=state+' · '+cases.length+' reports';
 let key=JSON.stringify(cases.map(c=>[c.id,c.updated]));
 if(key!==polled){polled=key;$('#cases').innerHTML=cases.map((c,i)=>'<button class="incident" onclick="detail(cases['+i+'])"><small>'+esc(c.id)+' · '+esc(c.state)+'</small><h3>'+esc(c.type)+'</h3><p>'+esc(c.alias)+' · '+esc(c.title)+' · '+clock(c.elapsed)+'</p>'+c.hits.map(h=>'<em>'+esc(h.name)+'</em>').join('')+'</button>').join('')||'<p>Waiting for a flagged call…</p>'}
 if(modal.open&&modal.dataset.case){let c=cases.find(x=>x.id===modal.dataset.case);if(c&&modal.dataset.updated!=c.updated)detail(c)}
}
setInterval(poll,1300);modal.onclose=()=>{modal.dataset.case=''};
function detail(c){
 let pos=modal.scrollTop;
 pop('<small>'+esc(c.id)+' · '+esc(c.state)+'</small><h2>'+esc(c.type)+'</h2><p>'+esc(new Date(c.start).toLocaleString())+' · '+clock(c.elapsed)+'<br>'+esc(c.title)+' · '+esc(c.lang)+'<br>'+esc(c.source)+'<br>Reporter: '+esc(c.alias)+'<br>Caller (entered): '+esc(c.caller)+'<br>Amounts mentioned: '+esc((c.amounts||[]).join(', ')||'None extracted')+'<br>'+(c.manual?'User flagged':'Automatic flag')+' · Simulated call</p><h3>Evidence timeline</h3>'+c.hits.map(h=>'<p><strong>'+clock(h.t)+' '+esc(h.name)+'</strong><br>'+esc(h.text)+'</p>').join('')+'<h3>Heard so far · notes or transcript</h3>'+c.rows.map(x=>'<p>'+clock(x.t)+' '+esc(x.text)+'</p>').join('')+'<footer>Caller identity unverified. Location unavailable during playback.</footer>'+(window.Device?'':'<button class="light" onclick="print()">Print / save PDF</button>'));modal.dataset.case=c.id;modal.dataset.updated=c.updated;modal.scrollTop=pos
}
async function clearDesk(){if(!confirm('Delete demo reports in this browser? Use Reset to remove imported recordings.'))return;if(token)try{await api('clear',{})}catch{return toast('Laptop unavailable')};local={};localStorage.removeItem('events');modal.close();poll()}
function goBack(){if(modal.open)modal.close();else if(page==='call')finish();else if(page==='done')home();else login()}
if(sessionStorage.getItem('callshield.reset')){
 sessionStorage.removeItem('callshield.reset');
 home();
 toast('Session reset');
}else login();
function review(i){
 let x=items[i];pop('<h2>Review transcript</h2><p>Check the speech against the recording. Each time marks the end of a phrase in seconds. Changes apply to this playback only.</p><textarea style="height:36vh" id="edit">'+esc(x.rows.map(r=>r.t+' '+r.text).join('\n'))+'</textarea><p id="issue"></p><button class="primary" onclick="reviewPlay('+i+')">Play reviewed call</button>')
}
function reviewPlay(i){
 let lines=$('#edit').value.trim().split(/\r?\n/).filter(x=>x.trim()).map(line=>{let [t,...text]=line.trim().split(/\s+/);return {t:Number(t),text:text.join(' ')}});
 if(!lines.length||lines.some((r,k)=>!Number.isFinite(r.t)||r.t<0||!r.text||(k&&r.t<lines[k-1].t))){$('#issue').textContent='Check the time and text on each line.';return}
 items[i]={...items[i],rows:lines,kind:'Reviewed transcript'};start(i)
}

function guide(){pop('<h2>Pause and verify</h2><p>A caller cannot place you under digital arrest. Hang up and check the claim through a number you look up independently.</p><p>Never share an OTP, PIN or password. If money was lost, call 1930 promptly and report at cybercrime.gov.in.</p><h3>References</h3><p>PIB · Digital arrest advisory, PRID 2355644<br>RBI · Financial Literacy Week 2026, KYC fraud leaflet<br>USENIX Security 2023 · Diving into Robocall Content with SnorCall</p><p>CallShield is a training prototype. Its rules and warnings have not been independently validated.</p>')}
function shieldTap(){if(page==='call')report();else if(page==='home')upload();else guide()}
let speech;
async function localSpeech(file,lang,progress){
 progress.textContent='Decoding audio…';
 const ctx=new AudioContext({sampleRate:16000});
 let decoded;try{decoded=await ctx.decodeAudioData(await file.arrayBuffer())}finally{await ctx.close()}
 if(decoded.duration>360)throw Error('Choose a clip under six minutes.');
 let pcm=decoded.getChannelData(0).slice();
 if(decoded.numberOfChannels>1){let right=decoded.getChannelData(1);for(let i=0;i<pcm.length;i++)pcm[i]=(pcm[i]+right[i])/2}
 progress.textContent='Loading multilingual Whisper…';
 const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2');
 env.allowLocalModels=false;
 speech??=await pipeline('automatic-speech-recognition','onnx-community/whisper-tiny',{device:'wasm',dtype:'q8',progress_callback:p=>{if(p.status==='progress')progress.textContent='Loading '+p.file+' · '+Math.round(p.progress)+'%'}});
 progress.textContent='Transcribing audio on this device…';
 const result=await speech(pcm,{...(lang==='auto'?{}:{language:lang}),task:'transcribe',chunk_length_s:25,stride_length_s:4,return_timestamps:true});
 const lines=(result.chunks||[]).map(c=>({t:Math.min(Math.max(0,decoded.duration-.05),c.timestamp[1]??decoded.duration),text:c.text.trim()})).filter(x=>x.text);
 if(!lines.length)throw Error('No speech recognised.');
 return {title:file.name,file,lang,rows:lines,kind:'Browser Whisper · Review before use'}
}

// Use the playback detector directly, without file matching or model downloads.
function tryText(){
 show('sample',roleHeader() + `
  <section>
   <small>TRANSCRIPT LAB · RULES ONLY</small>
   <h1>When does the call turn risky?</h1>
   <p>Edit the example in English, Hindi or Telugu. Use one phrase per line. Nothing here is saved to the incident desk.</p>
   <label for="sampleText">Caller transcript</label>
   <textarea id="sampleText" maxlength="2500" rows="6">I am calling from the police department.
There is a warrant in your name.
Stay on the line.
Transfer one lakh immediately.</textarea>
   <button class="primary" onclick="analyseText()">Check transcript</button>
   <div id="evidence" aria-live="polite"></div>
   <button class="link" onclick="home()">Check a recording</button>
  </section>`);
 analyseText();
 $('#sampleText').oninput=()=>$('#evidence').replaceChildren();
}
function analyseText(){
 const lines=$('#sampleText').value.split(/\n/).map(s=>s.trim()).filter(Boolean);
 const output=$('#evidence');
 if(!lines.length || lines.length>40){
  output.textContent='Enter between 1 and 40 phrases.';
  return;
 }
 const rows=lines.map((text,index)=>({text,index}));
 const first=rows.findIndex((_,i)=>detect(rows.slice(0,i+1)).level===3);
 const {hits,level}=detect(rows);
 const title=first>=0 ? 'Critical risk from line '+(first+1) :
   level===2 ? 'High risk' : level ? 'Caution' : 'No match. This does not guarantee safety.';
 output.innerHTML='<h2>'+title+'</h2>'+hits.map(hit=>
  '<p><strong>Line '+(hit.index+1)+' · '+esc(hit.name)+'</strong><br>'+esc(hit.text)+'</p>'
 ).join('');
}
