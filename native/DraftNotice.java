package com.paytin.budget;

import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Locale;

// Build notifications only from parsed fields. Never include SMS text or pins.
final class DraftNotice {
 final String title, body, expanded;
 static String balances(double mpesa,double savings,boolean masked){return balances(mpesa,savings,masked,"Ziidi");}
 static String balances(double mpesa,double savings,boolean masked,String provider){
   if(masked)return "";
   DecimalFormat fmt=new DecimalFormat("#,##0.00",DecimalFormatSymbols.getInstance(Locale.US));
   String text=mpesa>=0?"M-PESA balance KES "+fmt.format(mpesa):"";
   if(savings>=0)text+=(text.isEmpty()?"":" · ")+provider+" balance KES "+fmt.format(savings);
   return text;
 }
 DraftNotice(String kind,String currency,double amount,String provider,String channel,String party,double fee,boolean privatePreview){
   String action, direction="";
   switch(kind){
     case "income": action="Money received";direction="From ";break;
     case "expense":
       action="Send Money".equals(channel)?"Money sent":"Withdrawal".equals(channel)?"Cash withdrawn":"Payment";
       direction="Withdrawal".equals(channel)?"At ":"To ";break;
     case "invest": action=provider+("Ziidi".equals(provider)?" investment":" deposit");break;
     case "withdraw": action=provider+" withdrawal";break;
     case "fuliza": action="Fuliza credit";break;
     default: action="Transaction";
   }
   DecimalFormat fmt=new DecimalFormat("#,##0.00",DecimalFormatSymbols.getInstance(Locale.US));
   title=privatePreview?action+" detected":action+" · "+currency+" "+fmt.format(amount);
   String source=provider;
   if(!channel.isEmpty()&&!channel.equalsIgnoreCase(action)&&!channel.equals("Send Money"))
     source+=" · "+channel;
   String who=privatePreview||party.isEmpty()?"":direction+party;
   body=(who.isEmpty()?source:who)+" · Tap to review";
   expanded=(who.isEmpty()?"":who+"\n")+source+
     (fee>0&&!privatePreview?" · Fee "+currency+" "+fmt.format(fee):"")+"\nTap to view in Penny.";
 }
}
