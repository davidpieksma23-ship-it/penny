package com.paytin.budget;
import android.app.*;
import android.content.*;
import android.service.notification.*;
import java.security.MessageDigest;
import org.json.*;
public class PennyListener extends NotificationListenerService {
 static volatile boolean connected;
 @Override public void onListenerConnected(){
   connected=true;
   if(!prefs(this).getBoolean("on",false))return;
   try{for(StatusBarNotification n:getActiveNotifications())onNotificationPosted(n);}catch(Exception ignored){}
 }
 @Override public void onListenerDisconnected(){
   connected=false;
   if(prefs(this).getBoolean("on",false))requestRebind(new ComponentName(this,PennyListener.class));
 }
 @Override public void onDestroy(){connected=false;super.onDestroy();}
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("penny_drafts",Context.MODE_PRIVATE);}
 @Override public void onNotificationPosted(StatusBarNotification s){
 try{
 SharedPreferences p=prefs(this);
 if(!p.getBoolean("on",false)||s.getPostTime()<p.getLong("since",0))return;
 android.os.Bundle e=s.getNotification().extras;
 String pkg=s.getPackageName();
 if(pkg.equals(getPackageName()))return;
 String title=String.valueOf(e.getCharSequence(Notification.EXTRA_TITLE,""));
 boolean sms=pkg.equals(android.provider.Telephony.Sms.getDefaultSmsPackage(this));
 android.os.Parcelable[] messages=e.getParcelableArray(Notification.EXTRA_MESSAGES);

 if(messages!=null&&messages.length>0){
   for(int i=0;i<messages.length;i++){
     if(!(messages[i] instanceof android.os.Bundle))continue;
     android.os.Bundle msg=(android.os.Bundle)messages[i];
     long time=msg.getLong("time",s.getPostTime());
     if(time<p.getLong("since",0))continue;
     String from=String.valueOf(msg.getCharSequence("sender",""));
     if(android.os.Build.VERSION.SDK_INT>=28&&msg.getParcelable("sender_person") instanceof Person)
       from=String.valueOf(((Person)msg.getParcelable("sender_person")).getName());
     if(!TransactionParser.supported(pkg,from,sms))from=title;
     if(TransactionParser.supported(pkg,from,sms)){
       receive(this,from,String.valueOf(msg.getCharSequence("text","")),time);

     }
   }
 }
 if(TransactionParser.supported(pkg,title,sms)){
   CharSequence[] lines=e.getCharSequenceArray(Notification.EXTRA_TEXT_LINES);
   if(lines!=null)for(CharSequence line:lines){
     receive(this,title,String.valueOf(line),s.getPostTime());

   }
   if(messages==null||messages.length==0){
   receive(this,title,String.valueOf(e.getCharSequence(Notification.EXTRA_BIG_TEXT,e.getCharSequence(Notification.EXTRA_TEXT,""))),s.getPostTime());

 }
 }

 }catch(Exception ignored){}
 }
 static String receive(Context context,String sender,String body,long time)throws Exception{
   String latest=null;
   for(String text:TransactionParser.confirmations(body)){
     String id=enqueue(context,prefs(context),sender,text,time);
     if(id!=null){latest=id;notifyDraft(context,id);}
   }
   return latest;
 }
 static final int NOTICE=7601;
 static void clearNotices(Context c){
   NotificationManager manager=c.getSystemService(NotificationManager.class);
   for(StatusBarNotification shown:manager.getActiveNotifications()){
     if(shown.getId()==NOTICE)manager.cancel(shown.getTag(),NOTICE);
   }
 }
 static Notification.Builder builder(Context context){
   return android.os.Build.VERSION.SDK_INT>=26?new Notification.Builder(context,"drafts"):new Notification.Builder(context);
 }
 static synchronized void notifyDraft(Context context,String added){
   try{
     SharedPreferences p=prefs(context);
     JSONArray queue=new JSONArray(p.getString("queue","[]"));
     JSONObject row=null;
     for(int i=queue.length()-1;i>=0;i--){
       JSONObject entry=queue.getJSONObject(i);
       if(added.equals(entry.optString("id"))){row=entry;break;}
     }
     if(row==null)return;
     try{PennyMessagesPackage.signal(added);}catch(Exception ignored){}
     NotificationManager manager=context.getSystemService(NotificationManager.class);
     if(android.os.Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(new NotificationChannel("drafts","Transaction review",4));
     Intent open=context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
     if(open==null)return;
     open.setAction(Intent.ACTION_VIEW).setData(android.net.Uri.parse("com.paytin.budget://transaction-review").buildUpon().appendQueryParameter("receipt",added).build()).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
     PendingIntent review=PendingIntent.getActivity(context,NOTICE,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
     DraftNotice text=new DraftNotice(row.optString("kind"),row.optString("currency"),row.getDouble("amount"),
       row.optString("provider"),row.optString("channel"),row.optString("party"),row.optDouble("fee",0),p.getBoolean("privatePreview",false));
     String amounts=DraftNotice.balances(row.optDouble("mpesaBalance",-1),row.optDouble("savingsBalance",-1),p.getBoolean("privatePreview",false),row.optString("provider"));
     int icon=android.R.drawable.ic_dialog_info;
     Notification redacted=builder(context).setSmallIcon(icon).setContentTitle("Transaction detected")
       .setContentText("Unlock to review your draft in Penny.").setContentIntent(review).build();
     Notification.Builder b=builder(context).setSmallIcon(icon).setContentTitle(text.title).setContentText(amounts.isEmpty()?text.body:text.body.replace(" · Tap to review","")+" · "+amounts)
       .setStyle(new Notification.BigTextStyle().bigText(text.expanded+(amounts.isEmpty()?"":"\n"+amounts)))
       .setPriority(Notification.PRIORITY_HIGH).setVisibility(Notification.VISIBILITY_PRIVATE)
       .setPublicVersion(redacted).setAutoCancel(true).setContentIntent(review);
     manager.notify(added,NOTICE,b.build());
   }catch(Exception ignored){}
 }

 static String digest(String value)throws Exception{
 return android.util.Base64.encodeToString(MessageDigest.getInstance("SHA-256").digest(value.getBytes("UTF-8")),android.util.Base64.NO_WRAP);
 }
 static void mergeAmount(JSONObject row,String field,String value)throws JSONException{
   double amount=Double.parseDouble(value);
   if(row.has(field)&&row.optDouble(field)!=amount)row.put("conflict",true);
   else row.put(field,amount);
 }
 static synchronized String enqueue(Context context,SharedPreferences p,String sender,String text,long time)throws Exception{
 if(!p.getBoolean("on",false))return null;
 TransactionParser.Draft d=TransactionParser.draft(sender,text,time);
 if(d==null){
   if(text.matches("(?is).*confirmed.*")&&!TransactionParser.BLOCK.matcher(text).find())p.edit().putLong("unmatched",System.currentTimeMillis()).apply();
   return null;
 }
 String link=d.reference.isEmpty()?digest(text+time/60000):digest(d.reference);
 String id=digest(link+(d.kind.equals("fuliza")?"credit":"payment"));
 String seen=p.getString("seen","");

 JSONArray list=new JSONArray(p.getString("queue","[]"));
 // Expanded Android notifications may supply details missing in the first preview.
 for(int i=0;i<list.length();i++){
   JSONObject old=list.getJSONObject(i);
   if(!id.equals(old.optString("id")))continue;
   if((("invest".equals(d.kind)||"withdraw".equals(d.kind))&&!d.provider.equals(old.optString("provider")))||old.optDouble("amount")!=Double.parseDouble(d.amount)||!d.currency.equals(old.optString("currency"))){
     old.put("conflict",true);p.edit().putString("queue",list.toString()).apply();return null;
   }
   // Repair an unedited legacy draft only on a matching, fuller receipt. Keep its pin and ID.
   if(!d.kind.equals(old.optString("kind"))){
     if(old.optBoolean("edited")||old.has("savingsBalance")||!"withdraw".equals(old.optString("kind"))||
        !"Ziidi".equals(old.optString("provider"))||!TransactionParser.repairsWithdrawal(d)){
       old.put("conflict",true);p.edit().putString("queue",list.toString()).apply();return null;
     }
     old.put("provider",d.provider).put("kind",d.kind).put("income",true).put("channel",d.channel).put("party",d.party);
   }
   if(!old.optBoolean("edited")){
     if(!d.party.isEmpty()&&(old.optString("party").isEmpty()||d.party.startsWith(old.optString("party")+" ")))old.put("party",d.party);
     if(!d.channel.isEmpty()&&(old.optString("channel").isEmpty()||d.channel.equals("Pochi la Biashara")))old.put("channel",d.channel);
   }
   if(!d.mpesaBalance.isEmpty())mergeAmount(old,"mpesaBalance",d.mpesaBalance);
   if(d.savingsBalance!=null&&!d.savingsBalance.isEmpty())mergeAmount(old,"savingsBalance",d.savingsBalance);
   if(!d.fee.isEmpty())mergeAmount(old,"fee",d.fee);

   p.edit().putString("queue",list.toString()).apply();
   return null;
 }
 if(seen.contains(id))return null;
 JSONObject entry=new JSONObject().put("id",id).put("link",link).put("currency",d.currency)
 .put("amount",Double.parseDouble(d.amount)).put("income",d.kind.equals("income")).put("time",d.time)
 .put("provider",d.provider).put("kind",d.kind).put("party",d.party).put("channel",d.channel).put("due",d.due);
 if(!d.mpesaBalance.isEmpty())entry.put("mpesaBalance",Double.parseDouble(d.mpesaBalance));
 entry.put("direct",d.direct).put("receivedAt",System.currentTimeMillis()).put("delivery",time);
 if(!d.fee.isEmpty())entry.put("fee",Double.parseDouble(d.fee));
 if(d.outstanding!=null)entry.put("outstanding",Double.parseDouble(d.outstanding));
 if(d.savingsBalance!=null&&!d.savingsBalance.isEmpty())entry.put("savingsBalance",Double.parseDouble(d.savingsBalance));
 if(d.kind.equals("expense")&&d.direct&&p.getBoolean("smartPlaces",false))entry.put("smartPlace",true);
 list.put(entry);

 p.edit().putLong("detected",System.currentTimeMillis()).putString("queue",list.toString()).putString("seen",id+seen.substring(0,Math.min(4400,seen.length()))).apply();
 PennyPin.capture(context,p,id,d.time);
 return id;
 }
}
