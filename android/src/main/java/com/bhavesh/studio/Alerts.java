package com.bhavesh.studio;

import android.app.*;
import android.content.*;
import android.os.Build;
import java.util.*;
import java.text.SimpleDateFormat;
import org.json.JSONObject;

public class Alerts extends BroadcastReceiver {
 static final int SDK=Build.VERSION.SDK_INT;
 static final String[] channels={"running","timers","daily","thoughts","rest","forest"};
 static final String[] labels={"Live countdown","Timer complete","Daily reminders","Motivation","Sleep timer","Forest care"};
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("alerts",0);}
 static boolean exact(Context c){return SDK<31||c.getSystemService(AlarmManager.class).canScheduleExactAlarms();}
 static boolean enabled(Context c){return c.getSystemService(NotificationManager.class).areNotificationsEnabled();}
 static void setup(Context c){
  if(SDK>=26)for(int i=0;i<channels.length;i++){
   int importance=i==1?4:i==2?3:2;
   c.getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel(channels[i],labels[i],importance));
  }
 }
 static void post(Context c,int id,int channel,String title,String text,long end){
  if(!enabled(c))return;
  Intent open=new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
  PendingIntent tap=PendingIntent.getActivity(c,0,open,PendingIntent.FLAG_IMMUTABLE);
  Notification.Builder b=SDK>=26?new Notification.Builder(c,channels[channel]):new Notification.Builder(c);
  b.setContentTitle(title).setContentText(text).setSmallIcon(R.drawable.bell).setColor(0xffef741a)
   .setContentIntent(tap).setAutoCancel(end==0).setStyle(new Notification.BigTextStyle().bigText(text));
  if(end>0)b.setWhen(end).setUsesChronometer(true).setChronometerCountDown(true).setOngoing(true);
  if(SDK<26&&(channel==1||channel==2))b.setDefaults(Notification.DEFAULT_SOUND);
  try{c.getSystemService(NotificationManager.class).notify(id,b.build());}catch(SecurityException ignored){}
 }
 static void schedule(Context c,int id,long at){
  PendingIntent pi=PendingIntent.getBroadcast(c,id,new Intent(c,Alerts.class).putExtra("id",id).putExtra("at",at),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  AlarmManager am=c.getSystemService(AlarmManager.class);
  prefs(c).edit().putLong("at"+id,at).apply();
  if(at==0){am.cancel(pi);return;}
  if(id<=3&&exact(c)){
   try{am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi);return;}catch(SecurityException ignored){}
  }
  am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pi);
 }
 static void timer(Context c,int id,long end,String name){
  if(id<1||id>3)return;
  SharedPreferences p=prefs(c);
  long previous=p.getLong("at"+id,0);
  if(end==0&&previous==0)return;
  if(end==0&&previous<=System.currentTimeMillis()){
   new Alerts().onReceive(c,new Intent().putExtra("id",id).putExtra("at",previous));
   return;
  }
  p.edit().putString("name"+id,name).apply();
  schedule(c,id,end);
  c.getSystemService(NotificationManager.class).cancel(id);
  if(end>0)post(c,id,0,name,"Timer running",end);
 }
 static String date(Calendar day){return new SimpleDateFormat("yyyy-MM-dd",Locale.US).format(day.getTime());}
 static void daily(Context c,int id){
  SharedPreferences p=prefs(c);
  int days=p.getInt("frequency",3);
  if(id==5&&days==0||id==4&&p.getString("tasks","{}").equals("{}")){schedule(c,id,0);return;}
  Calendar day=Calendar.getInstance();
  day.set(Calendar.HOUR_OF_DAY,id==4?19:11);
  day.set(Calendar.MINUTE,id==4?0:p.getInt("index",0)*17%60);
  day.set(Calendar.SECOND,0);day.set(Calendar.MILLISECOND,0);
  if(id==5&&p.getLong("last",0)>0){
   day.setTimeInMillis(p.getLong("last",0));
   day.add(Calendar.DATE,days);
   day.set(Calendar.HOUR_OF_DAY,11);day.set(Calendar.MINUTE,p.getInt("index",0)*17%60);
  }
  while(day.getTimeInMillis()<=System.currentTimeMillis())day.add(Calendar.DATE,1);
  schedule(c,id,day.getTimeInMillis());
 }
 static void forest(Context c,int id,long at){
  long now=System.currentTimeMillis();
  if(at<=now){schedule(c,id,0);return;}
  Calendar time=Calendar.getInstance();time.setTimeInMillis(at);
  int hour=time.get(Calendar.HOUR_OF_DAY);
  if(hour>=21||hour<9){
   if(hour>=21)time.add(Calendar.DATE,1);
   time.set(Calendar.HOUR_OF_DAY,9);time.set(Calendar.MINUTE,15);
  }
  long target=time.getTimeInMillis();
  if(prefs(c).getLong("at"+id,0)!=target)schedule(c,id,target);
 }
 static void refresh(Context c){
  setup(c);
  for(int i=1;i<=3;i++){
   long at=prefs(c).getLong("at"+i,0);
   if(at>0)timer(c,i,at>System.currentTimeMillis()?at:0,prefs(c).getString("name"+i,"Timer"));
  }
  daily(c,4);daily(c,5);
  for(int id=6;id<=7;id++){
   long at=prefs(c).getLong("at"+id,0);
   if(at>System.currentTimeMillis())schedule(c,id,at);
  }
 }
 private static boolean occasional(SharedPreferences p){
  int n=(p.getInt("quietCount",0)+1)%20;
  p.edit().putInt("quietCount",n).apply();
  return n==0;
 }
 public void onReceive(Context c,Intent intent){
  int id=intent.getIntExtra("id",0);
  SharedPreferences p=prefs(c);
  if(id==0){if(p.contains("frequency"))refresh(c);return;}
  long at=p.getLong("at"+id,0),now=System.currentTimeMillis();
  if(at==0||at!=intent.getLongExtra("at",0)||now<at-500)return;
  if(id<=3){
   p.edit().remove("at"+id).apply();
   c.getSystemService(NotificationManager.class).cancel(id);
   if(now-at<3600000)post(c,10+id,id==3?4:1,p.getString("name"+id,"Timer")+" complete",id==2?"Exercise done? Tick it in Workout.":id==3?"Sleep timer ended.":"Session ka time poora hua.",0);
   return;
  }
  int hour=Calendar.getInstance().get(Calendar.HOUR_OF_DAY);
  if(id==6||id==7){
   p.edit().remove("at"+id).apply();
   if(hour>=9&&hour<21&&now-at<6*3600000&&occasional(p))
    post(c,26,5,id==6?"Your forest needs you":"Your trees are starting to dry",
     "Finish a full challenge day to help your forest recover.",0);
   return;
  }
  if(id==5&&p.getInt("frequency",3)==0)return;
  if(hour>=9&&hour<21&&now-at<7200000){
   if(id==4){
    try{
     String text=new JSONObject(p.getString("tasks","{}")).optString(date(Calendar.getInstance()));
     if(!text.isEmpty()&&occasional(p))post(c,id,2,"Evening check-in",text,0);
    }catch(Exception ignored){}
   }else{
    int index=p.getInt("index",0);
    String[] thoughts=c.getResources().getStringArray(R.array.thoughts);
    if(occasional(p))post(c,id,3,"Bhavesh • Aaj ka thought",thoughts[index],0);
    p.edit().putLong("last",now).putInt("index",(index+137)%thoughts.length).apply();
   }
  }
  daily(c,id);
 }
}
