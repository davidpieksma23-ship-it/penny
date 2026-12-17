package com.paytin.budget;

import java.util.Locale;
import java.util.regex.*;

class TransactionParser {
 static final Pattern AMOUNT=Pattern.compile("(?i)\\b(KSHS?|KES|USD|UGX|TZS|NGN|ZAR|GHS|GBP|EUR|INR|AUD|CAD)\\.?\\s*((?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\\.[0-9]{1,2})?)(?![0-9]|[.,][0-9])");
 static final Pattern BLOCK=Pattern.compile("(?i)\\b(otp|pin|verification|passcode|password|request|failed|reversed|declined|pending|attempt|unsuccessful|do not share|security code|one.time|verification code|not successful|insufficient|cancelled)\\b");
 static boolean supported(String pkg,String sender,boolean sms){
   if(pkg.matches("com\\.(safaricom\\.(mpesa\\.lifestyle|selfcare)|kcb\\.mobile|equity\\.group\\.app|equitybank\\.equitymobile|coopbank\\.app)"))return true;
   if(!sms&&!pkg.matches("com\\.(google\\.android\\.apps\\.messaging|android\\.mms|samsung\\.android\\.messaging|transsion\\.message|microsoft\\.android\\.smsorganizer)"))return false;
   String id=sender.toUpperCase(Locale.ROOT).replaceFirst("\\s*[(\\[].*$","").replaceAll("[^A-Z0-9]","");
   return id.matches("ZIIDI|FULIZA|MPESA|SAFARICOM|KCB(BANK|MPESA|KENYA)?|EQUITY(BANK|BCDC)?|EQUITEL|NCBA(BANK)?|COOPBANK|COOPERATIVEBANK|AIRTELMONEY|FAMILYBANK|ABSA(KE|BANK)?|STANBIC|STANCHART|DTB(KENYA)?|IMBANK|M(SHWARI|COOPCASH)|CREDITBANK|POSTBANK|SBMBANK");
 }
 static String parse(String pkg,String sender,String body){
   return supported(pkg,sender,false)?parseBody(body):null;
 }
 static String parseBody(String body){
   if(body.length()>4000||BLOCK.matcher(body).find())return null;
   body=body.replace('\u00a0',' ').replaceAll("\\s+"," ");
   Matcher m=AMOUNT.matcher(body);
   if(!m.find())return null;
   String before=body.substring(0,m.start()).trim().toLowerCase(Locale.ROOT);
   String after=body.substring(m.end()).trim().toLowerCase(Locale.ROOT).replaceFirst("^[.:, -]+","");
   if(before.matches(".*(balance|bal|fee|charges?|cost)[: .-]*$"))return null;
   boolean in=before.matches(".*\\b(received|received a donation|received a gift|credited|credit|deposited|deposit|incoming transfer)( an amount| a sum)?( with| of| for| by| amount)?[:. -]*$")||after.matches("^(has been |was |successfully )?(received|credited|deposited)\\b.*");
   boolean out=before.matches(".*\\b(sent|paid|withdrawn|withdraw|withdrawal|debit|debited|spent|purchase|payment|transferred|transacted)( an amount| a sum)?( with| of| for| by| amount)?[:. -]*$")||after.matches("^(has been |was |successfully )?(sent|paid|withdrawn|debited|spent|transferred|used to buy)\\b.*");
   if(in==out)return null;
   String currency=m.group(1).toUpperCase(Locale.ROOT);
   return (currency.startsWith("KSH")?"KES":currency)+"|"+m.group(2).replace(",","")+"|"+in;
 }
 static String capture(String pattern,String text){
   Matcher m=Pattern.compile(pattern,Pattern.CASE_INSENSITIVE).matcher(text);
   return m.find()?m.group(1):"";
 }
 static String money(String prefix,String text){
   String v=capture("(?:"+prefix+")[ :,]*(?:kshs?|kes)\\.?\\s*([0-9][0-9,]*(?:\\.[0-9]{1,2})?)",text);
   return v.replace(",","");
 }
 static String counterparty(String text,boolean incoming){
   Matcher amount=AMOUNT.matcher(text);
   if(!amount.find())return "";
   String tail=text.substring(amount.end()).trim();
   String direction=incoming?"(?:received |credited )?from":"(?:(?:sent|paid|transferred) )?to";
   Matcher start=Pattern.compile("(?i)^(?:has been |was |successfully )?"+direction+"\\s+").matcher(tail);
   if(!start.find())return "";
   String name=tail.substring(start.end())
     .replaceFirst("(?i)^(?:pochi la biashara|buy goods and services|till(?: no\\.?)?)\\s*[:\\-]?\\s*","")
     .replaceFirst("^[+*0-9]{4,16}\\s*[-:]?\\s*","")
     .split("(?i)\\s+(?:on \\d|at \\d|for |via |using |through |to pochi|pochi la biashara|new m-pesa|account |transaction cost|till (?:no|number)|ref:|[+*0-9]{4,})|[.,] (?:New|Transaction|Balance)\\b",2)[0]
     .replaceFirst("[ .,:-]+$","").trim();
   if(!name.matches("[\\p{L}\\p{N} .&'’/()\\-]{1,80}")||name.matches(".*\\d{4}.*")||!name.matches(".*\\p{L}.*"))return "";
   if(!name.equals(name.toUpperCase(Locale.ROOT)))return name;
   StringBuilder result=new StringBuilder();
   boolean upper=true;
   for(char c:name.toLowerCase(Locale.ROOT).toCharArray()){
     result.append(upper?Character.toUpperCase(c):c);
     upper=c==' '||c=='-';
   }
   return result.toString();
 }
 static String channel(String text,boolean incoming){
   String lower=text.toLowerCase(Locale.ROOT);
   if(lower.contains("pochi la biashara")||lower.contains("pochi la biasha"))return "Pochi la Biashara";
   if(incoming)return "Money received";
   if(lower.contains("paybill")||lower.contains("pay bill")||lower.contains("for account"))return "PayBill";
   if(lower.contains("paid to")||lower.contains("buy goods")||lower.contains("till number"))return "Buy Goods and Services";
   if(lower.contains("sent to"))return "Send Money";
   return "";
 }
 static class Draft {
   String channel="";
   String amount,currency,kind,reference,party,fee,outstanding,due,provider,savingsBalance;
   long time;
 }
 static Draft draft(String sender,String raw,long timestamp){
   if(raw.length()>4000||BLOCK.matcher(raw).find())return null;
   String text=raw.replace('\u00a0',' ').replaceAll("\\s+"," ").trim();
   // A collapsed conversation can contain more than one confirmation.
   Matcher starts=Pattern.compile("(?i)\\b[A-Z0-9]{8,16} confirmed[.]").matcher(text);
   int last=0;
   while(starts.find())last=starts.start();
   text=text.substring(last);
   Draft d=new Draft();
   d.time=timestamp;
   d.currency="KES";
   d.reference=capture("(?:^|transaction code )([A-Z0-9]{8,16})(?= confirmed|[. ]|$)",text).toUpperCase(Locale.ROOT);
   if(!d.reference.matches(".*[0-9].*"))d.reference="";
   d.provider=(sender+" "+text).toUpperCase(Locale.ROOT).matches(".*M[- ]?PESA.*")?"M-PESA":"Bank";
   d.fee=money("transaction (?:cost|fee)|transfer fee",text);
   d.party="";
   String fuliza=money("Fuliza M-PESA amount is",text);
   String savings=money("successfully (?:invested|withdrawn)",text);
   if(!fuliza.isEmpty()){
     d.amount=fuliza;
     d.kind="fuliza";
     d.provider="Fuliza";
     d.outstanding=money("outstanding amount is",text);
     d.fee=money("access fee charged",text);
     d.due=capture("due on (\\d{1,2}/\\d{1,2}/\\d{2,4})",text);
     if(d.outstanding.isEmpty()||d.fee.isEmpty())return null;
   }else if(!savings.isEmpty()&&(sender+" "+text).toUpperCase(Locale.ROOT).contains("ZIIDI")){
     d.amount=savings;
     d.kind=text.toLowerCase(Locale.ROOT).contains("successfully invested")?"invest":"withdraw";
     d.provider="Ziidi";
     d.savingsBalance=money("ziidi balance is",text);
   }else{
     String result=parseBody(text);
     if(result==null)return null;
     String[] parts=result.split("[|]");
     d.currency=parts[0];d.amount=parts[1];
     d.kind=Boolean.parseBoolean(parts[2])?"income":"expense";
     if(text.toUpperCase(Locale.ROOT).contains("ZIIDI")){
       d.kind=d.kind.equals("income")?"withdraw":"invest";
       d.provider="Ziidi";
     }
     if(d.kind.equals("income")||d.kind.equals("expense")){
       d.party=counterparty(text,d.kind.equals("income"));
       if(d.provider.equals("M-PESA"))d.channel=channel(text,d.kind.equals("income"));
     }
   }
   String date=capture(" on (\\d{1,2}/\\d{1,2}/\\d{2,4} at \\d{1,2}:\\d{2} [AP]M)",text);
   if(!date.isEmpty())try{
     java.text.SimpleDateFormat format=new java.text.SimpleDateFormat("d/M/yy 'at' h:mm a",Locale.US);
     format.setLenient(false);
     format.setTimeZone(java.util.TimeZone.getTimeZone("Africa/Nairobi"));
     if(d.provider.equals("M-PESA"))d.time=format.parse(date).getTime();
   }catch(Exception ignored){}
   return Double.parseDouble(d.amount)>0?d:null;
 }
}
