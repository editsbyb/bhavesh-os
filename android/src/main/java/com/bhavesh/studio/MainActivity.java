package com.bhavesh.studio;

import android.app.*;
import android.media.ExifInterface;
import com.google.mlkit.common.model.RemoteModelManager;
import com.google.android.gms.tasks.Tasks;
import android.widget.FrameLayout;
import androidx.core.view.*;
import java.util.concurrent.*;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.view.*;
import android.webkit.*;
import androidx.core.content.FileProvider;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.*;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;
import com.google.mlkit.vision.text.devanagari.DevanagariTextRecognizerOptions;
import com.google.mlkit.nl.translate.*;
import com.google.mlkit.common.model.DownloadConditions;
import org.json.JSONObject;
import java.io.*;
import java.util.*;

public class MainActivity extends Activity {
 private WebView web;
 private ValueCallback<Uri[]> chooser;
 private Uri camera;
 private final Map<String,byte[]> previews=new ConcurrentHashMap<>();
 private final String home="https://bhavesh.app/index.html";
 private final Handler photoTimer=new Handler(Looper.getMainLooper());
 private final Handler timer=new Handler(Looper.getMainLooper());
 protected void onCreate(Bundle b){
  super.onCreate(b);
  Alerts.refresh(this);
  if(Build.VERSION.SDK_INT>=31)getSplashScreen().setOnExitAnimationListener(view->view.remove());
  int bg=getSharedPreferences("appearance",MODE_PRIVATE).getInt("background",getColor(R.color.launch_bg));
  getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(bg));
  web=new WebView(this);
  web.setBackgroundColor(bg);
  WindowCompat.setDecorFitsSystemWindows(getWindow(),false);
  FrameLayout root=new FrameLayout(this);
  root.setBackgroundColor(bg);
  root.addView(web,new FrameLayout.LayoutParams(-1,-1));
  ViewCompat.setOnApplyWindowInsetsListener(root,(v,w)->{
   int mask=WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime();
   androidx.core.graphics.Insets safe=w.getInsets(mask);
   // Resize the child itself. WebView ignores content padding on many phones.
   v.setPadding(safe.left,safe.top,safe.right,safe.bottom);
   return WindowInsetsCompat.CONSUMED;
  });
  setContentView(root);
  ViewCompat.requestApplyInsets(root);
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);
  s.setAllowContentAccess(true);s.setMediaPlaybackRequiresUserGesture(false);
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    Uri uri=r.getUrl();
    if(r.hasGesture()&&r.isForMainFrame()&&("https".equals(uri.getScheme())||"http".equals(uri.getScheme()))&&!"bhavesh.app".equals(uri.getHost())){
     try{startActivity(new Intent(Intent.ACTION_VIEW,uri).addCategory(Intent.CATEGORY_BROWSABLE));}catch(ActivityNotFoundException ignored){}
    }
    return true;
   }
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();
    String p=u.getPath();
    if("https".equals(u.getScheme())&&"bhavesh.app".equals(u.getHost())&&p!=null&&!p.contains("..")){
     if(p.startsWith("/chosen/")){
      byte[] pixels=previews.remove(p);
      if(pixels==null)return new WebResourceResponse("text/plain","UTF-8",null);
      return new WebResourceResponse("image/jpeg",null,200,"OK",Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(pixels));
     }
     String ext=p.substring(p.lastIndexOf('.')+1);
     String type=ext.equals("js")||ext.equals("mjs")?"application/javascript":ext.equals("woff2")?"font/woff2":MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
     try{return new WebResourceResponse(type==null?"application/octet-stream":type,"UTF-8",getAssets().open(p.substring(1)));}catch(Exception ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
  });
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(chooser!=null)chooser.onReceiveValue(null);
    chooser=cb;camera=null;
    try{
     Intent intent;
     if(params.isCaptureEnabled()&&java.util.Arrays.toString(params.getAcceptTypes()).contains("audio")){intent=new Intent(MediaStore.Audio.Media.RECORD_SOUND_ACTION);}else if(params.isCaptureEnabled()){
      File dir=new File(getCacheDir(),"shots");dir.mkdirs();
      new File(dir,"photo.jpg").delete();camera=FileProvider.getUriForFile(MainActivity.this,getPackageName()+".files",new File(dir,"photo.jpg"));
      intent=new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT,camera)
       .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);
     }else intent=params.createIntent().putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE);
     startActivityForResult(intent,14);
    }catch(Exception e){chooser=null;cb.onReceiveValue(null);android.widget.Toast.makeText(MainActivity.this,"Use Upload to choose a file.",0).show();}
    return true;
   }
  });
  web.addJavascriptInterface(new Bridge(),"AndroidBridge");
  web.loadUrl(home);
 }
 protected void onActivityResult(int code,int result,Intent data){
  if(code==37){
   int id=exportRequest;
   exportRequest=-1;
   Uri uri=data==null?null:data.getData();
   if(result!=RESULT_OK||uri==null||!"content".equals(uri.getScheme())){
    reply(id,"Cancelled",false);
    return;
   }
   files.execute(()->{
    try{
     exportStream=getContentResolver().openOutputStream(uri,"wt");
     if(exportStream==null)throw new IOException();
     exportTicket=UUID.randomUUID().toString();
     reply(id,exportTicket,true);
    }catch(Exception e){reply(id,"Cannot open destination",false);}
   });
   return;
  }
  if(code==16){
   int id=photoRequest;
   photoRequest=-1;
   Uri source=photoUri!=null?photoUri:(data==null?null:data.getData());
   boolean captured=photoUri!=null;
   photoUri=null;
   if(result!=RESULT_OK||source==null){reply(id,"",true);return;}
   if(!"content".equals(source.getScheme())||(!captured&&getPackageName().concat(".files").equals(source.getAuthority()))){reply(id,"Choose an image from Photos.",false);return;}
   files.execute(()->{
    try{reply(id,readPhoto(source),true);}
    catch(Exception | OutOfMemoryError e){reply(id,"Could not read that photo. Choose a JPG or PNG from your phone.",false);}
    finally{if(captured)new File(getCacheDir(),"shots/workout.jpg").delete();}
   });
   return;
  }
  if(code==14&&chooser!=null){
   Uri[] list=result!=RESULT_OK?null:camera!=null?new Uri[]{camera}:WebChromeClient.FileChooserParams.parseResult(result,data);
   if(result==RESULT_OK&&camera==null&&data!=null&&data.getClipData()!=null){
    android.content.ClipData clips=data.getClipData();
    list=new Uri[clips.getItemCount()];
    for(int i=0;i<list.length;i++)list[i]=clips.getItemAt(i).getUri();
   }
   if(list!=null)for(Uri u:list)if(!"content".equals(u.getScheme())){list=null;break;}
   chooser.onReceiveValue(list);chooser=null;
  }else super.onActivityResult(code,result,data);
 }
 public void onBackPressed(){
  web.evaluateJavascript("!!(window.handleNativeBack && handleNativeBack())",v->{if(!"true".equals(v))moveTaskToBack(true);});
 }
 private void reply(int id,String text,boolean ok){
  runOnUiThread(()->{if(!isDestroyed())web.evaluateJavascript("window.b14reply?.("+id+","+JSONObject.quote(text)+","+ok+")",null);});
 }

 private final ExecutorService files=Executors.newSingleThreadExecutor();
 private int photoRequest=-1;
 private Uri photoUri;
 private String readPhoto(Uri uri) throws IOException {
  BitmapFactory.Options opts=new BitmapFactory.Options();
  opts.inJustDecodeBounds=true;
  try(InputStream in=getContentResolver().openInputStream(uri)){BitmapFactory.decodeStream(in,null,opts);}
  if(opts.outWidth<=0||opts.outHeight<=0)throw new IOException();
  opts.inJustDecodeBounds=false;
  opts.inSampleSize=1;
  while(Math.max(opts.outHeight,opts.outWidth)/opts.inSampleSize>2000)opts.inSampleSize*=2;
  int orientation=1;
  try(InputStream in=getContentResolver().openInputStream(uri)){orientation=new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION,1);}catch(Exception ignored){}
  Bitmap bmp;
  try(InputStream in=getContentResolver().openInputStream(uri)){bmp=BitmapFactory.decodeStream(in,null,opts);}
  if(bmp==null)throw new IOException();
  Matrix transform=new Matrix();
  float scale=Math.min(1f,1440f/Math.max(bmp.getWidth(),bmp.getHeight()));
  transform.postScale(scale,scale);
  if(orientation==3||orientation==4)transform.postRotate(180);
  if(orientation==5||orientation==6)transform.postRotate(90);
  if(orientation==7||orientation==8)transform.postRotate(270);
  if(orientation==2||orientation==4||orientation==5||orientation==7)transform.postScale(-1,1);
  Bitmap result=Bitmap.createBitmap(bmp,0,0,bmp.getWidth(),bmp.getHeight(),transform,true);
  if(result!=bmp)bmp.recycle();
  ByteArrayOutputStream bytes=new ByteArrayOutputStream();
  result.compress(Bitmap.CompressFormat.JPEG,85,bytes);result.recycle();
  // Keep large photos out of the WebView's JavaScript message.
  String path="/chosen/"+UUID.randomUUID()+".jpg";
  previews.put(path,bytes.toByteArray());
  photoTimer.postDelayed(()->previews.remove(path),120000L);
  return path;
 }
 private boolean installed(String language)throws Exception{
  if("en".equals(language))return true;
  TranslateRemoteModel m=new TranslateRemoteModel.Builder(language).build();
  return Tasks.await(RemoteModelManager.getInstance().isModelDownloaded(m),12,TimeUnit.SECONDS);
 }
 private final Map<String,Translator> readers=new HashMap<>();
 private final Map<String,com.google.android.gms.tasks.Task<Void>> models=new HashMap<>();
 public void onRequestPermissionsResult(int code,String[] names,int[] results){super.onRequestPermissionsResult(code,names,results);if(code==21){Alerts.refresh(this);web.evaluateJavascript("window.refreshAlerts?.()",null);}}
 private int exportRequest=-1;
 private OutputStream exportStream;
 private String exportTicket;
 private void closeExport(){
  try{if(exportStream!=null)exportStream.close();}catch(IOException ignored){}
  exportStream=null;
  exportTicket=null;
 }
 public class Bridge{
  @JavascriptInterface public void brainExport(int id,String name){
   runOnUiThread(()->{
    if(exportRequest!=-1){reply(id,"Busy",false);return;}
    files.execute(()->closeExport());
    exportRequest=id;
    try{
     Intent picker=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
       .setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,new File(name).getName());
     startActivityForResult(picker,37);
    }catch(Exception e){exportRequest=-1;reply(id,"No file picker",false);}
   });
  }
  @JavascriptInterface public void brainWrite(int id,String ticket,String data,boolean last){
   files.execute(()->{
    if(exportTicket==null||!exportTicket.equals(ticket)){reply(id,"Expired",false);return;}
    try{
     exportStream.write(android.util.Base64.decode(data,android.util.Base64.DEFAULT));
     if(last){exportStream.flush();closeExport();}
     reply(id,"Saved",true);
    }catch(Exception e){closeExport();reply(id,"Write failed",false);}
   });
  }
  @JavascriptInterface public void forestWarnings(long first,long second){runOnUiThread(()->{
   Alerts.forest(MainActivity.this,6,first);Alerts.forest(MainActivity.this,7,second);
   if(first==0||first>System.currentTimeMillis())getSystemService(NotificationManager.class).cancel(26);
  });}
  @JavascriptInterface public void shareForest(String image){
   if(image==null||image.length()>6000000)return;
   files.execute(()->{
    try{
     byte[] jpeg=android.util.Base64.decode(image,android.util.Base64.DEFAULT);
     if(jpeg.length<4||jpeg[0]!=(byte)255||jpeg[1]!=(byte)216)return;
     File dir=new File(getCacheDir(),"shots");dir.mkdirs();
     File out=new File(dir,"My-Life-Forest.jpg");
     try(FileOutputStream stream=new FileOutputStream(out)){stream.write(jpeg);}
     Uri uri=FileProvider.getUriForFile(MainActivity.this,getPackageName()+".files",out);
     Intent send=new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM,uri)
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
     runOnUiThread(()->{if(!isDestroyed())startActivity(Intent.createChooser(send,"Share My Life Forest"));});
    }catch(Exception e){runOnUiThread(()->android.widget.Toast.makeText(MainActivity.this,"Could not share the forest.",0).show());}
   });
  }
  @JavascriptInterface public boolean alertsOn(){return Alerts.enabled(MainActivity.this);}
  @JavascriptInterface public boolean precise(){return Alerts.exact(MainActivity.this);}
  @JavascriptInterface public void askAlerts(boolean manual){runOnUiThread(()->{
   SharedPreferences p=Alerts.prefs(MainActivity.this);
   if(!manual&&p.contains("asked"))return;
   boolean asked=p.contains("asked");
   p.edit().putBoolean("asked",true).apply();
   if(Alerts.enabled(MainActivity.this))return;
   if(Build.VERSION.SDK_INT>=33&&(!asked||shouldShowRequestPermissionRationale("android.permission.POST_NOTIFICATIONS")))
    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},21);
   else if(manual)startActivity(new Intent("android.settings.APPLICATION_DETAILS_SETTINGS",Uri.parse("package:"+getPackageName())));
  });}
  @JavascriptInterface public void exactSettings(){runOnUiThread(()->{
   try{startActivity(new Intent("android.settings.REQUEST_SCHEDULE_EXACT_ALARM",Uri.parse("package:"+getPackageName())));}catch(Exception ignored){}
  });}
  @JavascriptInterface public void alarm(int id,long at,String name){runOnUiThread(()->Alerts.timer(MainActivity.this,id,at,name));}
  @JavascriptInterface public void reminders(String tasks,int freq){runOnUiThread(()->{
   Alerts.prefs(MainActivity.this).edit().putString("tasks",tasks).putInt("frequency",Math.max(0,Math.min(7,freq))).apply();
   if(freq==0)getSystemService(NotificationManager.class).cancel(5);
   Alerts.daily(MainActivity.this,4);Alerts.daily(MainActivity.this,5);
  });}
  @JavascriptInterface public void testAlert(){runOnUiThread(()->Alerts.post(MainActivity.this,21,1,"Notifications ready","Bhavesh ke alerts ab yahan milenge.",0));}
  @JavascriptInterface public void workoutImage(int id,boolean capture){runOnUiThread(()->{
   if(photoRequest!=-1){reply(id,"Close the previous photo picker.",false);return;}
   photoRequest=id;
   photoUri=null;
   try{
    Intent pick;
    if(capture){
     File dir=new File(getCacheDir(),"shots");dir.mkdirs();
     File target=new File(dir,"workout.jpg");target.delete();
     photoUri=FileProvider.getUriForFile(MainActivity.this,getPackageName()+".files",target);
     pick=new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT,photoUri)
      .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);
    }else pick=new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    startActivityForResult(pick,16);
   }catch(Exception e){photoRequest=-1;photoUri=null;reply(id,"Cannot open camera or photos. Try Files.",false);}
  });}
  @JavascriptInterface public void model(int id,String source,boolean download){
   if(!"en".equals(source)&&!"mr".equals(source)){reply(id,"Unsupported language",false);return;}
   files.execute(()->{
    try{
     if(!download){reply(id,installed("hi")&&installed(source)?"ready":"needed",true);return;}
     android.net.ConnectivityManager cm=(android.net.ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);
     if(cm!=null&&cm.getActiveNetwork()==null){reply(id,"You’re offline. Turn on Wi-Fi or mobile data for this first download.",false);return;}
     Translator translator=Translation.getClient(new TranslatorOptions.Builder().setSourceLanguage(source).setTargetLanguage("hi").build());
     translator.downloadModelIfNeeded(new DownloadConditions.Builder().build())
      .addOnSuccessListener(v->reply(id,"ready",true))
      .addOnFailureListener(e->reply(id,"Download failed. Connect to the internet, check free storage and enable Android Download Manager.",false))
      .addOnCompleteListener(v->translator.close());
    }catch(Exception e){reply(id,"Cannot check language files. Check Google Play services and retry.",false);}
   });
  }
  @JavascriptInterface public void setNativeTheme(boolean dark){runOnUiThread(()->{
   int color=Color.parseColor(dark?"#161513":"#faf8f6");web.setBackgroundColor(color);
   getSharedPreferences("appearance",MODE_PRIVATE).edit().putInt("background",color).apply();
   getWindow().setStatusBarColor(color);getWindow().setNavigationBarColor(color);
   ((View)web.getParent()).setBackgroundColor(color);
   WindowInsetsControllerCompat bars=WindowCompat.getInsetsController(getWindow(),web);
   bars.setAppearanceLightStatusBars(!dark);
   bars.setAppearanceLightNavigationBars(!dark);
  });}
  @JavascriptInterface public void translate(int id,String lang,String text){
   runOnUiThread(()->{
    try{
     String src=TranslateLanguage.fromLanguageTag(lang);
     if(src==null){reply(id,"Language not supported",false);return;}
     if(!"en".equals(src)&&!"mr".equals(src)){reply(id,"Unsupported language",false);return;}
     if(!readers.containsKey(src)){
      Translator client=Translation.getClient(new TranslatorOptions.Builder().setSourceLanguage(src).setTargetLanguage("hi").build());
      readers.put(src,client);
      models.put(src,client.downloadModelIfNeeded(new DownloadConditions.Builder().build()));
     }
     Translator t=readers.get(src);
     models.get(src).onSuccessTask(v->t.translate(text))
      .addOnSuccessListener(x->reply(id,x,true)).addOnFailureListener(e->{
       if(readers.get(src)==t){readers.remove(src);models.remove(src);t.close();}
       reply(id,"Translation unavailable. Check your language files and retry.",false);
      });
    }catch(Exception e){reply(id,"Could not start translation.",false);}
   });
  }
  @JavascriptInterface public void recognize(int id,String lang,String jpeg){
   try{
    byte[] raw=android.util.Base64.decode(jpeg,0);
    Bitmap b=BitmapFactory.decodeByteArray(raw,0,raw.length);
    TextRecognizer o="en".equals(lang)?TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS):TextRecognition.getClient(new DevanagariTextRecognizerOptions.Builder().build());
    o.process(InputImage.fromBitmap(b,0)).addOnSuccessListener(t->{
       org.json.JSONArray boxes=new org.json.JSONArray();
       for(com.google.mlkit.vision.text.Text.TextBlock block:t.getTextBlocks()){
        for(com.google.mlkit.vision.text.Text.Line line:block.getLines()){
         Rect r=line.getBoundingBox();
         if(r!=null&&!r.isEmpty())boxes.put(new org.json.JSONArray().put(line.getText()).put(r.left).put(r.top).put(r.width()).put(r.height()));
        }
       }
       reply(id,boxes.length()==0?t.getText():boxes.toString(),true);
      })
      .addOnFailureListener(e->reply(id,"OCR failed. Try another page.",false)).addOnCompleteListener(t->{b.recycle();o.close();});
   }catch(Exception e){reply(id,"Cannot read this page.",false);}
  }
  @JavascriptInterface public void secure(boolean on){runOnUiThread(()->{if(on)getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);});}
  @JavascriptInterface public void sleepTimer(int seconds){
   timer.removeCallbacksAndMessages(null);
   if(seconds>0)timer.postDelayed(()->web.evaluateJavascript("plus14.endSleep()",null),seconds*1000L);
  }
 }
 protected void onDestroy(){for(Translator client:readers.values())client.close();readers.clear();models.clear();files.execute(()->closeExport());files.shutdown();photoTimer.removeCallbacksAndMessages(null);previews.clear();timer.removeCallbacksAndMessages(null);web.destroy();super.onDestroy();}
}