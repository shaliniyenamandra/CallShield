package in.callshield.demo;
import android.app.Activity;
import android.os.*;
import android.webkit.*;
import android.content.*;
import android.net.Uri;
import android.widget.*;
import android.view.*;
import java.io.*;
public class MainActivity extends Activity {
 WebView w;
 ValueCallback<Uri[]> upload;
 static final String HOST="http://127.0.0.1:8765/";
 public void onCreate(Bundle b){
  super.onCreate(b);
  FrameLayout base=new FrameLayout(this);
  base.setBackgroundColor(0xff201b19);
  base.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;});
  w=new WebView(this);base.addView(w);setContentView(base);w.setKeepScreenOn(true);
  w.getSettings().setJavaScriptEnabled(true);w.getSettings().setDomStorageEnabled(true);
  w.getSettings().setAllowFileAccess(false);w.getSettings().setMediaPlaybackRequiresUserGesture(false);
  w.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    String u=r.getUrl().toString();
    if(u.startsWith(HOST+"api/")||u.startsWith("blob:"))return null; if(!u.startsWith(HOST))return new WebResourceResponse("text/plain","UTF-8",null);
    String f=r.getUrl().getPath().substring(1);
    if(u.startsWith(HOST)&&f.matches("index.html|app.js|engine.js|style.css|cues.js")){
     try{return new WebResourceResponse(f.endsWith("mp3")?"audio/mpeg":f.endsWith("js")?"application/javascript":f.endsWith("css")?"text/css":"text/html",f.endsWith("mp3")?null:"UTF-8",getAssets().open(f));}catch(Exception e){}
    }
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
  });
  w.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(upload!=null)upload.onReceiveValue(null);upload=cb;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"audio/*","video/mp4"}).addCategory(Intent.CATEGORY_OPENABLE),7);return true;}
    catch(Exception e){upload=null;return false;}
   }
  });
  w.addJavascriptInterface(new Object(){
   @JavascriptInterface public void overlay(){runOnUiThread(()->floating());}
   @JavascriptInterface public void buzz(){((Vibrator)getSystemService(VIBRATOR_SERVICE)).vibrate(VibrationEffect.createWaveform(new long[]{0,300,120,400},-1));}
   @JavascriptInterface public void sms(String number,String body){runOnUiThread(()->{
    try{startActivity(new Intent(Intent.ACTION_SENDTO,Uri.parse("smsto:"+number.replaceAll("[^+0-9]",""))).putExtra("sms_body",body));}
    catch(Exception e){Toast.makeText(MainActivity.this,"No SMS app available",Toast.LENGTH_LONG).show();}
   });}
  },"Device");
  w.loadUrl(HOST+"index.html");
 }
 protected void onActivityResult(int code,int result,Intent data){super.onActivityResult(code,result,data);if(code==7&&upload!=null){upload.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));upload=null;}}
 public void onBackPressed(){w.evaluateJavascript("goBack()",null);}
 public void onPause(){super.onPause();w.evaluateJavascript("if(page==='call' && !player.paused)toggle()",null);}

 View bubble; boolean awaiting;
 void floating(){
  if(bubble!=null){removeShield();return;}
  if(!android.provider.Settings.canDrawOverlays(this)){
   awaiting=true;
   startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName())));return;
  }
  WindowManager wm=getWindowManager();
  int size=(int)(54*getResources().getDisplayMetrics().density);
  WindowManager.LayoutParams a=new WindowManager.LayoutParams(size,size,WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,android.graphics.PixelFormat.TRANSLUCENT);
  a.gravity=Gravity.TOP|Gravity.LEFT;a.x=20;a.y=180;
  ImageView iv=new ImageView(this);iv.setContentDescription("CallShield");iv.setImageResource(getResources().getIdentifier("shield","drawable",getPackageName()));
  iv.setOutlineProvider(new ViewOutlineProvider(){public void getOutline(View v,android.graphics.Outline o){o.setOval(0,0,v.getWidth(),v.getHeight());}});iv.setClipToOutline(true);
  iv.setOnTouchListener(new View.OnTouchListener(){
   float x,y;int left,top;boolean moved;
   public boolean onTouch(View v,MotionEvent e){
    float dx=e.getRawX()-x,dy=e.getRawY()-y;
    switch(e.getActionMasked()){
     case 0:x=e.getRawX();y=e.getRawY();left=a.x;top=a.y;moved=false;break;
     case 2:if(Math.hypot(dx,dy)>12)moved=true;
      a.x=Math.max(0,Math.min(getResources().getDisplayMetrics().widthPixels-size,left+(int)dx));
      a.y=Math.max(0,Math.min(getResources().getDisplayMetrics().heightPixels-size,top+(int)dy));wm.updateViewLayout(v,a);break;
     case 1:if(!moved){
      startActivity(new Intent(MainActivity.this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT));
      w.postDelayed(()->w.evaluateJavascript("shieldTap()",null),300);
     }break;
    }return true;
   }
  });
  try{wm.addView(iv,a);bubble=iv;}catch(Exception e){Toast.makeText(this,"Overlay unavailable",Toast.LENGTH_SHORT).show();}
 }
 void removeShield(){if(bubble!=null){getWindowManager().removeView(bubble);bubble=null;}}
 protected void onResume(){super.onResume();if(awaiting){awaiting=false;if(android.provider.Settings.canDrawOverlays(this))floating();}}
 protected void onDestroy(){removeShield();super.onDestroy();}
}
