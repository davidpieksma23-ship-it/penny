package com.paytin.budget;

import android.content.*;
import android.provider.Telephony;
import android.telephony.SmsMessage;

// Only new, system-delivered messages. Never query the inbox.
public final class PennySms extends BroadcastReceiver {
 @Override public void onReceive(Context context, Intent intent) {
   if(!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(intent.getAction()))return;
   SharedPreferences prefs=PennyListener.prefs(context);
   if(!prefs.getBoolean("on",false)||!prefs.getBoolean("sms",false))return;
   try {
     SmsMessage[] parts=Telephony.Sms.Intents.getMessagesFromIntent(intent);
     if(parts==null||parts.length==0)return;
     String from=parts[0].getOriginatingAddress();
     if(!TransactionParser.mobileSender(from))return;
     StringBuilder text=new StringBuilder();
     for(SmsMessage part:parts){
       if(!from.equals(part.getOriginatingAddress())||part.getMessageBody()==null)return;
       text.append(part.getMessageBody());
     }
     long time=parts[0].getTimestampMillis();
     String id=PennyListener.receive(context,from,text.toString(),time>0?time:System.currentTimeMillis());
     if(id!=null){
       // Keep this receiver alive just long enough for a one-shot location fix.
       if(prefs.getBoolean("pins",false)&&android.os.Build.VERSION.SDK_INT>=30){
         PendingResult work=goAsync();
         new android.os.Handler(android.os.Looper.getMainLooper()).postDelayed(work::finish,8500);
       }
       PennyListener.notifyDraft(context,id);
     }
   }catch(Exception ignored){}
 }
}
