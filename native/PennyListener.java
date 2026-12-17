package com.paytin.budget;
import android.app.*;
import android.content.*;
import android.service.notification.*;
import java.security.MessageDigest;
import org.json.*;
public class PennyListener extends NotificationListenerService {
 static SharedPreferences prefs(Context c){return c.getSharedPreferences("penny_drafts",Context.MODE_PRIVATE);}
 @Override public void onNotificationPosted(StatusBarNotification s){
 try{
 SharedPreferences p=prefs(this);
 if(!p.getBoolean("on",false)||(s.getNotification().flags&Notification.FLAG_GROUP_SUMMARY)!=0)return;
 android.os.Bundle e=s.getNotification().extras;
 String text=String.valueOf(e.getCharSequence(Notification.EXTRA_TEXT,""));
 String data=TransactionParser.parse(s.getPackageName(),String.valueOf(e.getCharSequence(Notification.EXTRA_TITLE,"")),text);
 if(data==null)return;
 String id=android.util.Base64.encodeToString(MessageDigest.getInstance("SHA-256").digest((s.getPackageName()+text+s.getPostTime()/60000).getBytes("UTF-8")),android.util.Base64.NO_WRAP);
 String seen=p.getString("seen","");
 if(seen.contains(id))return;
 JSONArray list=new JSONArray(p.getString("queue","[]"));
 String[] fields=data.split("[|]");
 list.put(new JSONObject().put("id",id).put("currency",fields[0]).put("amount",Double.parseDouble(fields[1])).put("income",Boolean.parseBoolean(fields[2])).put("time",s.getPostTime()));
 while(list.length()>50)list.remove(0);
 p.edit().putString("queue",list.toString()).putString("seen",id+seen.substring(0,Math.min(4400,seen.length()))).apply();
 NotificationManager manager=getSystemService(NotificationManager.class);
 if(android.os.Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(new NotificationChannel("drafts","Transaction review",3));
 Intent open=getPackageManager().getLaunchIntentForPackage(getPackageName());
 if(open==null)return;
 open.setAction(Intent.ACTION_VIEW).setData(android.net.Uri.parse("com.paytin.budget://transaction-review")).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
 Notification.Builder b=android.os.Build.VERSION.SDK_INT>=26?new Notification.Builder(this,"drafts"):new Notification.Builder(this);
 manager.notify(7601,b.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("Penny").setContentText("What was this transaction for? Open Penny to review.").setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).setContentIntent(PendingIntent.getActivity(this,7601,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE)).build());
 }catch(Exception ignored){}
 }
}
