package com.paytin.budget;
import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.*;
import com.facebook.react.uimanager.ViewManager;
import android.content.*;
import java.util.*;
import org.json.*;
public class PennyMessagesPackage implements ReactPackage {
 static java.lang.ref.WeakReference<ReactApplicationContext> active=new java.lang.ref.WeakReference<>(null);
 static void signal(String id){
   ReactApplicationContext context=active.get();
   if(context!=null&&context.hasActiveReactInstance())context.emitDeviceEvent("PennyTransaction",id);
 }
 public List createViewManagers(ReactApplicationContext c){return Collections.emptyList();}
 public List<NativeModule> createNativeModules(ReactApplicationContext c){return Collections.singletonList(new Messages(c));}
 public static class Messages extends ReactContextBaseJavaModule {
 final ReactApplicationContext ctx;
 final SharedPreferences prefs;
 Messages(ReactApplicationContext c){super(c);ctx=c;active=new java.lang.ref.WeakReference<>(c);prefs=PennyListener.prefs(c);}
 public String getName(){return "PennyMessages";}
 @ReactMethod public void configure(boolean on,Promise promise){
 try{
 if(on)prefs.edit().putBoolean("on",true).putLong("since",prefs.getLong("since",System.currentTimeMillis())).apply();
 else {prefs.edit().clear().apply();ctx.getSystemService(android.app.NotificationManager.class).cancel(7601);}
 ctx.startActivity(new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
 promise.resolve(true);
 }catch(Exception e){promise.reject("settings",e);}
 }
 @ReactMethod public void status(Promise promise){
 String access=android.provider.Settings.Secure.getString(ctx.getContentResolver(),"enabled_notification_listeners");
 WritableMap m=Arguments.createMap();
 m.putBoolean("connected",PennyListener.connected);
 m.putDouble("detected",prefs.getLong("detected",0));
 m.putDouble("unmatched",prefs.getLong("unmatched",0));
 android.app.NotificationManager manager=ctx.getSystemService(android.app.NotificationManager.class);
 boolean canNotify=manager.areNotificationsEnabled();
 if(android.os.Build.VERSION.SDK_INT>=26&&manager.getNotificationChannel("drafts")!=null)canNotify=canNotify&&manager.getNotificationChannel("drafts").getImportance()!=0;
 m.putBoolean("canNotify",canNotify);
 m.putBoolean("enabled",prefs.getBoolean("on",false));
 m.putBoolean("allowed",access!=null&&access.contains(ctx.getPackageName()+"/"));
 m.putString("queue",prefs.getString("queue","[]"));promise.resolve(m);
 }
 @ReactMethod public void editParty(String id,String name,String channel,Promise promise){
 try{
 synchronized(PennyListener.class){
 JSONArray list=new JSONArray(prefs.getString("queue","[]"));
 for(int i=0;i<list.length();i++){
   JSONObject row=list.getJSONObject(i);
   if(id.equals(row.optString("id"))){
     row.put("party",name.trim()).put("channel",channel).put("edited",true);
     prefs.edit().putString("queue",list.toString()).apply();
     promise.resolve(true);return;
   }
 }
 }
 promise.reject("draft","Receipt unavailable");
 }catch(Exception e){promise.reject("draft",e);}
 }
 @ReactMethod public void dismiss(String id,Promise promise){
 try{
 synchronized(PennyListener.class){
 JSONArray list=new JSONArray(prefs.getString("queue","[]"));
 for(int i=list.length()-1;i>=0;i--)if(list.getJSONObject(i).getString("id").equals(id))list.remove(i);
 prefs.edit().putString("queue",list.toString()).apply();}
 promise.resolve(true);
 }catch(Exception e){promise.reject("draft",e);}
 }
 }
}
