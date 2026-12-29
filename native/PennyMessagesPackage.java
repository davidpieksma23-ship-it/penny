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
 Messages(ReactApplicationContext c){super(c);ctx=c;active=new java.lang.ref.WeakReference<>(c);prefs=PennyListener.prefs(c);
 c.addActivityEventListener(new BaseActivityEventListener(){
 @Override public void onNewIntent(Intent intent){
 String text=consume(intent);
 if(text!=null&&ctx.hasActiveReactInstance())ctx.emitDeviceEvent("PennySharedText",text);
 }
 });
 }
 private String consume(Intent intent){
 if(intent==null||!Intent.ACTION_SEND.equals(intent.getAction())||!"text/plain".equals(intent.getType()))return null;
 try{
 String text=intent.getStringExtra(Intent.EXTRA_TEXT);
 intent.removeExtra(Intent.EXTRA_TEXT);
 return text==null?null:text.substring(0,Math.min(text.length(),1500)).trim();
 }catch(RuntimeException invalid){return null;}
 }
 @ReactMethod public void whatsappDraft(String url,Promise promise){
 try{
 if(!url.startsWith("https://wa.me/"))throw new IllegalArgumentException();
 Intent draft=new Intent(Intent.ACTION_VIEW,android.net.Uri.parse(url))
 .setPackage("com.whatsapp").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
 ctx.startActivity(draft);
 promise.resolve(true);
 }catch(RuntimeException unavailable){promise.reject("UNAVAILABLE","Open personal WhatsApp first.");}
 }
 @ReactMethod public void sharedText(Promise promise){
 android.app.Activity activity=ctx.getCurrentActivity();
 promise.resolve(activity==null?null:consume(activity.getIntent()));
 }
 public String getName(){return "PennyMessages";}
 @ReactMethod public void paymentApps(Promise promise){
   try{
     android.content.pm.PackageManager pm=ctx.getPackageManager();
     Intent filter=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
     WritableArray apps=Arguments.createArray();
     Set<String> seen=new HashSet<>();
     for(android.content.pm.ResolveInfo info:pm.queryIntentActivities(filter,0)){
       String id=info.activityInfo.packageName;
       if(ctx.getPackageName().equals(id)||!seen.add(id))continue;
       WritableMap app=Arguments.createMap();
       app.putString("id",id);
       app.putString("name",info.loadLabel(pm).toString());
       apps.pushMap(app);
     }
     promise.resolve(apps);
   }catch(RuntimeException e){promise.reject("apps","Unable to list apps");}
 }
 @ReactMethod public void openPayment(String id,Promise promise){
   try{
     Intent launch=ctx.getPackageManager().getLaunchIntentForPackage(id);
     if(launch==null||ctx.getPackageName().equals(id))throw new IllegalArgumentException();
     ctx.startActivity(launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
     promise.resolve(true);
   }catch(RuntimeException e){promise.reject("open","Unable to open app");}
 }
 @ReactMethod public void foregroundPins(boolean enabled){PennyPin.foreground=enabled;}
 @ReactMethod public void smartPlaces(boolean enabled,Promise promise){
 synchronized(PennyListener.class){
   if(enabled&&(!prefs.getBoolean("on",false)||!PennyPin.precise(ctx))){
     promise.reject("permission","Allow precise location first.");return;
   }
   prefs.edit().putBoolean("smartPlaces",enabled).apply();
 }
 promise.resolve(true);
 }
 @ReactMethod public void captureOptions(boolean sms, boolean pins,Promise promise){
 synchronized(PennyListener.class){
   if(!prefs.getBoolean("on",false)){promise.reject("off","Enable alerts first.");return;}
   prefs.edit().putBoolean("sms",sms).putBoolean("pins",pins).apply();
 }
 promise.resolve(true);
 }
 @ReactMethod public void disablePins(Promise promise){
 prefs.edit().putBoolean("pins",false).apply();promise.resolve(true);
 }
 @ReactMethod public void clearDrafts(Promise promise){
 synchronized(PennyListener.class){prefs.edit().clear().apply();}
 PennyListener.clearNotices(ctx);
 promise.resolve(true);
 }
 @ReactMethod public void configure(boolean on,Promise promise){
 try{
 if(on)prefs.edit().putBoolean("on",true).putLong("since",prefs.getLong("since",System.currentTimeMillis())).apply();
 else {synchronized(PennyListener.class){prefs.edit().clear().apply();}PennyListener.clearNotices(ctx);}
 ctx.startActivity(new Intent("android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
 promise.resolve(true);
 }catch(Exception e){promise.reject("settings",e);}
 }
 @ReactMethod public void privatePreview(boolean enabled,Promise promise){
   try{
     synchronized(PennyListener.class){
       prefs.edit().putBoolean("privatePreview",enabled).apply();
       if(enabled)PennyListener.clearNotices(ctx);
     }
     promise.resolve(true);
   }catch(Exception e){promise.reject("preview",e);}
 }
 @ReactMethod public void guardEnabled(Promise promise){
   promise.resolve(PennyAmount.store(ctx).contains("guardPlan"));
 }
 @ReactMethod public void refreshGuard(String plan,Promise promise){
   SharedPreferences store=PennyAmount.store(ctx);
   synchronized(PennyAmount.class){
     if(store.contains("guardPlan"))guardPopups(plan,promise);
     else promise.resolve(true);
   }
 }
 @ReactMethod public void guardPopups(String plan,Promise promise){
   synchronized(PennyAmount.class){
     SharedPreferences.Editor editor=PennyAmount.store(ctx).edit();
     if(plan.isEmpty())editor.remove("guardPlan");
     else editor.putString("guardPlan",plan);
     editor.apply();
   }
   promise.resolve(true);
 }
 @ReactMethod public void addGuardTile(Promise promise){
   try{
     if(android.os.Build.VERSION.SDK_INT<33)throw new IllegalStateException();
     ctx.getSystemService(android.app.StatusBarManager.class).requestAddTileService(
        new ComponentName(ctx,PennyGuardTile.class),"Check amount",
        android.graphics.drawable.Icon.createWithResource(ctx,android.R.drawable.ic_dialog_info),
        ctx.getMainExecutor(),result->promise.resolve(result==1||result==2));
   }catch(Exception e){promise.reject("tile",e);}
 }
 @ReactMethod public void status(Promise promise){
 String access=android.provider.Settings.Secure.getString(ctx.getContentResolver(),"enabled_notification_listeners");
 WritableMap m=Arguments.createMap();
 synchronized(PennyListener.class){
   if(!prefs.contains("device"))prefs.edit().putString("device",UUID.randomUUID().toString()).apply();
   m.putString("device",prefs.getString("device",""));
 }
 m.putBoolean("sms",prefs.getBoolean("sms",false)&&ctx.checkSelfPermission("android.permission.RECEIVE_SMS")==0);
 m.putBoolean("privatePreview",prefs.getBoolean("privatePreview",false));
 m.putBoolean("smartPlaces",prefs.getBoolean("smartPlaces",false));
 m.putBoolean("precise",PennyPin.precise(ctx));
 if(android.os.Build.VERSION.SDK_INT>=28)m.putBoolean("services",ctx.getSystemService(android.location.LocationManager.class).isLocationEnabled());
 m.putBoolean("pins",prefs.getBoolean("pins",false)&&PennyPin.granted(ctx));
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
     // Older versions misread Ziidi ads. Only reclassify on explicit user correction.
     if("Ziidi".equals(row.optString("provider"))&&!row.has("savingsBalance")){
       boolean income="withdraw".equals(row.optString("kind"));
       row.put("provider","M-PESA").put("kind",income?"income":"expense").put("income",income);
     }
     row.put("party",name.trim()).put("channel",channel).put("edited",true);
     prefs.edit().putString("queue",list.toString()).apply();
     promise.resolve(true);return;
   }
 }
 }
 promise.reject("draft","Receipt unavailable");
 }catch(Exception e){promise.reject("draft",e);}
 }
 // Preserve the notification so tapping it opens the posted transaction.
 @ReactMethod public void markRecorded(ReadableArray ids,Promise promise){
 try{
   synchronized(PennyListener.class){
     Set<String> recorded=new HashSet<>();
     for(int i=0;i<ids.size();i++)recorded.add(ids.getString(i));
     JSONArray list=new JSONArray(prefs.getString("queue","[]"));
     for(int i=list.length()-1;i>=0;i--)if(recorded.contains(list.getJSONObject(i).getString("id")))list.remove(i);
     prefs.edit().putString("queue",list.toString()).apply();
   }
   promise.resolve(true);
 }catch(Exception e){promise.reject("draft",e);}
 }
 @ReactMethod public void dismiss(String id,Promise promise){
 try{
 synchronized(PennyListener.class){
 JSONArray list=new JSONArray(prefs.getString("queue","[]"));
 for(int i=list.length()-1;i>=0;i--)if(list.getJSONObject(i).getString("id").equals(id))list.remove(i);
 prefs.edit().putString("queue",list.toString()).apply();}
 ctx.getSystemService(android.app.NotificationManager.class).cancel(id,PennyListener.NOTICE);
 promise.resolve(true);
 }catch(Exception e){promise.reject("draft",e);}
 }
 }
}
