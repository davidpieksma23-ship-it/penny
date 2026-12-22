package com.paytin.budget;

import java.util.Locale;
import java.util.regex.*;

class TransactionParser {
 static final Pattern AMOUNT=Pattern.compile("(?i)\\b(KSHS?|KES|USD|UGX|TZS|NGN|ZAR|GHS|GBP|EUR|INR|AUD|CAD)\\.?\\s*((?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\\.[0-9]{1,2})?)(?![0-9]|[.,][0-9])");
 static final Pattern BLOCK=Pattern.compile("(?i)\\b(otp|pin|verification|passcode|password|request|failed|reversed|declined|pending|attempt|unsuccessful|do not share|security code|one.time|verification code|not successful|insufficient|cancelled)\\b");
 static boolean mobileSender(String from){
   return from!=null&&from.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]","").matches("MPESA|MPESABUSINESS|POCHI|POCHILABIASHARA|FULIZA|ZIIDI|SAFARICOM|MSHWARI|KCBMPESA");
 }
 static String[] confirmations(String text){
   return text.split("(?i)(?<=\\s)(?=[A-Z0-9]{8,16}\\s+confirmed\\b)");
 }
 static boolean supported(String pkg,String sender,boolean sms){
   if(pkg.matches("com\\.(safaricom\\.(mpesa\\.lifestyle|selfcare)|kcb\\.mobile|equity\\.group\\.app|equitybank\\.equitymobile|coopbank\\.app)"))return true;
   if(!sms&&!pkg.matches("com\\.(google\\.android\\.apps\\.messaging|android\\.mms|samsung\\.android\\.messaging|transsion\\.message|microsoft\\.android\\.smsorganizer)"))return false;
   String id=sender.toUpperCase(Locale.ROOT).replaceFirst("\\s*[(\\[].*$","").replaceAll("[^A-Z0-9]","");
   return mobileSender(id)||id.matches("ZIIDI|FULIZA|MPESA|SAFARICOM|KCB(BANK|MPESA|KENYA)?|EQUITY(BANK|BCDC)?|EQUITEL|NCBA(BANK)?|COOPBANK|COOPERATIVEBANK|AIRTELMONEY|FAMILYBANK|ABSA(KE|BANK)?|STANBIC|STANCHART|DTB(KENYA)?|IMBANK|M(SHWARI|COOPCASH)|CREDITBANK|POSTBANK|SBMBANK");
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
   boolean in=before.matches(".*\\b(received|refunded|received a donation|received a gift|credited|credit|deposited|deposit|incoming transfer)( an amount| a sum)?( with| of| for| by| amount)?[:. -]*$")||after.matches("^(has been |was |successfully )?(received|refunded|credited|deposited)\\b.*");
   boolean out=before.matches(".*\\b(bought|purchased|sent|paid|withdrawn|withdraw|withdrawal|debit|debited|spent|purchase|payment|transferred|transacted)( an amount| a sum)?( with| of| for| by| amount)?[:. -]*$")||after.matches("^(has been |was |successfully )?(sent|paid|withdrawn|debited|spent|transferred|withdrawal|withdraw|used to buy|airtime purchased|worth of airtime)\\b.*");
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
   String direction=!incoming&&text.substring(0,amount.start()).toLowerCase(Locale.ROOT).contains("withdraw")?"from":incoming?"(?:received |credited )?from":"(?:(?:sent|paid|transferred) )?(?:to|at)";
   Matcher start=Pattern.compile("(?i)^(?:has been |was |successfully )?"+direction+"\\s+").matcher(tail);
   if(!start.find())return "";
   String name=tail.substring(start.end())
     .replaceFirst("(?i)^(?:pochi la biashara|buy goods and services|till(?: number| no\\.?)?)\\s*[:\\-]?\\s*","")
     .replaceFirst("^[+*0-9]{4,16}\\s*[-:]?\\s*","")
     .split("(?i)\\s+(?:on \\d|at \\d|for |into |via |using |through |to pochi|to your pochi|pochi la biashara|new m-pesa|account |transaction cost|till (?:no|number)|ref:|[+*0-9]{4,})|[.,] (?:New|Transaction|Balance)\\b",2)[0]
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
   if(incoming&&lower.contains("received"))return "Money received";
   if(lower.contains("airtime")&&!lower.contains("sent to")&&!lower.contains("paid to"))return "Airtime";
   if(lower.contains("withdraw"))return "Withdrawal";
   if(lower.contains("deposit"))return "Deposit";
   if(incoming)return "Money received";
   if(lower.contains("paybill")||lower.contains("pay bill")||lower.contains("for account"))return "PayBill";
   if(lower.contains("paid to")||lower.contains("buy goods")||lower.contains("till number"))return "Buy Goods and Services";
   if(lower.contains("sent to"))return "Send Money";
   return "";
 }
 static class Draft {
   String channel="", mpesaBalance="";
   boolean direct;
   String amount,currency,kind,reference,party,fee,outstanding,due,provider,savingsBalance;
   long time;
 }
 static boolean repairsWithdrawal(Draft d){
   return "income".equals(d.kind)&&"M-PESA".equals(d.provider)&&
     !d.reference.isEmpty()&&!d.party.isEmpty()&&"Money received".equals(d.channel);
 }
 static Draft draft(String sender,String raw,long timestamp){
   if(raw.length()>4000)return null;
   String text=raw.replace('\u00a0',' ').replaceAll("\\s+"," ").trim();
   // Security footers after a completed payment are not part of the payment.
   text=text.replaceFirst("(?i)\\s+(?:never share|do not share|keep your pin safe)\\b.*$","");
   if(BLOCK.matcher(text).find())return null;
   boolean airtime=Pattern.compile("(?i)\\b(?:bought|purchased) airtime\\b").matcher(text.split("(?i)m[- ]?pesa balance",2)[0]).find();
   text=text.replaceFirst("(?i)^([A-Z0-9]{8,16})\\s+confirmed[.:]?\\s*","$1 Confirmed. ")
      .replaceAll("(?i)\\bKSHS?\\s*\\.\\s*","Ksh ")
      .replaceAll("(?i)\\b(?:you have |you )?successfully (?:bought|purchased) (?:airtime (?:of |worth )?)?","purchased ")
      .replaceAll("(?i)\\b(?:you have )?received (?:a payment of |an amount of )","received ")
      .replaceAll("(?i)\\bto (?:buy goods till|till no\\.?|till number)[: ]+","to Till ");
   if(mobileSender(sender)&&text.toLowerCase(Locale.ROOT).contains("confirmed")){
     text=text.replaceFirst("(?i)\\bgive (kshs?|kes)(?=\\s*\\d[^.]{0,12}(?:\\.\\d{1,2})? cash to )","deposited $1")
       .replaceFirst("(?i)\\b(?:you have )?bought airtime (?:worth |of )?","purchased airtime worth ")
       .replaceFirst("(?i)\\bpurchased airtime worth ","purchased ")
       .replaceFirst("(?i)\\bpaid (?:via|through) m-pesa to ","paid to ").replaceFirst("(?i)\\bpaid (?:via|through) pochi la biashara to ","paid to Pochi la Biashara ");
   }
   // A collapsed conversation can contain more than one confirmation.
   Matcher starts=Pattern.compile("(?i)\\b[A-Z0-9]{8,16} confirmed[.]").matcher(text);
   int last=0;
   while(starts.find())last=starts.start();
   text=text.substring(last);
   // Classify only the transfer, never marketing following the reported balance.
   // Keep KCB M-PESA balance distinct from the mobile wallet balance.
   text=text.replaceAll("(?i)\\bKCB[- ]?M[- ]?PESA\\b","KCBMPESA");
   String transaction=text.split("(?i)\\b(?:new |your )?(?:m[- ]?pesa|(?:m[- ]?shwari|kcbmpesa)(?: savings)?(?: account)?) balance\\b|\\btransaction cost\\b",2)[0];
   Draft d=new Draft();
   d.time=timestamp;
   d.currency="KES";
   d.reference=capture("(?:^|transaction code )([A-Z0-9]{8,16})(?= confirmed|[. ]|$)",text).toUpperCase(Locale.ROOT);
   if(!d.reference.matches(".*[0-9].*"))d.reference="";
   d.provider=mobileSender(sender)||(sender+" "+text).toUpperCase(Locale.ROOT).matches(".*M[- ]?PESA.*")?"M-PESA":"Bank";
   d.direct=!d.reference.isEmpty()&&sender.trim().matches("(?i)M[- ]?PESA|ZIIDI");
   d.mpesaBalance=money("\\b(?:new |your )?m[- ]?pesa balance(?: is)?",text);
   d.fee=money("transaction (?:cost|fee)|transfer fee",text);
   d.party="";
   // A confirmed receipt takes precedence over offers and other products mentioned later.
   String parsed=parseBody(transaction);
   boolean received=parsed!=null&&parsed.endsWith("|true")&&transaction.toLowerCase(Locale.ROOT).contains("received");
   String fuliza=received?"":money("Fuliza M-PESA amount is",text);
   String savings=received?"":money("successfully (?:invested|withdrawn)",transaction);
   boolean bankSender=sender.trim().matches("(?i)m[- ]?shwari|kcb[- ]?m[- ]?pesa");
   Matcher amount=AMOUNT.matcher(transaction);
   boolean hasAmount=amount.find();
   String tail=hasAmount?transaction.substring(amount.end()).trim():"";
   String bank="(?:m[- ]?shwari|kcbmpesa)";
   String account="(?:your )?("+bank+")(?: savings)?(?: account)?";
   String cash="(?:your )?m[- ]?pesa(?: account)?";
   String end="(?=$|[.,]| on \\d| at \\d| of transaction code | ref[: ])";
   String verbs="^(?:has been |was )?(?:successfully )?(?:(?:received|withdrawn|sent|transferred|deposited|paid) )?";
   String out=capture(verbs+"(?:from "+cash+" )?(?:to|into) "+account+end,tail);
   String in=capture(verbs+"from "+account+"(?: to "+cash+")?"+end,tail);
   String service=in.isEmpty()?out:in;
   boolean special=transaction.matches("(?i).*\\b(?:loan\\w*|repay\\w*|lock\\w*|fixed|credit facility)\\b.*");
   if(!service.isEmpty() && !special && (parsed!=null || transaction.matches("(?i).*\\b(?:withdrawn|deposited|transferred)\\b.*")) &&
       amount.group(1).matches("(?i)KSHS?|KES") && (bankSender||sender.trim().matches("(?i)M[- ]?PESA"))){
     boolean kcb=service.equalsIgnoreCase("KCBMPESA");
     d.provider=kcb?"KCB M-PESA":"M-Shwari";
     d.amount=amount.group(2).replace(",","");
     d.kind=in.isEmpty()?"invest":"withdraw";
     d.savingsBalance=money("\\b"+(kcb?"kcbmpesa":"m[- ]?shwari")+"(?: savings)?(?: account)? balance(?: is)?",text);
     d.direct=!d.reference.isEmpty()&&(!bankSender||kcb==sender.toUpperCase(Locale.ROOT).startsWith("KCB"));
   }else if(!fuliza.isEmpty()){
     d.amount=fuliza;
     d.kind="fuliza";
     d.provider="Fuliza";
     d.outstanding=money("outstanding amount is",text);
     d.fee=money("access fee charged",text);
     d.due=capture("due on (\\d{1,2}/\\d{1,2}/\\d{2,4})",text);
     if(d.outstanding.isEmpty()||d.fee.isEmpty())return null;
   }else if(!savings.isEmpty()&&(sender.equalsIgnoreCase("ZIIDI")||transaction.toUpperCase(Locale.ROOT).contains("ZIIDI")||!money("ziidi balance is",text).isEmpty())){
     d.amount=savings;
     d.kind=text.toLowerCase(Locale.ROOT).contains("successfully invested")?"invest":"withdraw";
     d.provider="Ziidi";
     d.savingsBalance=money("ziidi balance(?: is)?",text);
   }else{
     if(bankSender||transaction.matches("(?i).*\\b"+bank+"\\b.*"))d.direct=false;
     String result=parsed;
     if(result==null)return null;
     String[] parts=result.split("[|]");
     d.currency=parts[0];d.amount=parts[1];
     d.kind=Boolean.parseBoolean(parts[2])?"income":"expense";
     boolean incoming=d.kind.equals("income");
     String party=counterparty(transaction,incoming);
     boolean personal=incoming&&Pattern.compile("(?i)\\bfrom\\s+[^.]{0,90}?(?:\\+?254|0)[17][0-9*]{8}\\b").matcher(transaction).find();
     if(!personal&&d.provider.equals("M-PESA")&&party.matches("(?i)^(?:your )?ziidi(?: mmf| money market fund)?(?: account)?$")){
       d.kind=incoming?"withdraw":"invest";
       d.provider="Ziidi";
       d.savingsBalance=money("ziidi balance(?: is)?",text);
     }else{
       d.party=party;
       if(d.provider.equals("M-PESA"))d.channel=airtime?"Airtime":channel(transaction,incoming);
     }
   }
   if(d.provider.equals("M-PESA")&&sender.toUpperCase(Locale.ROOT).contains("POCHI"))d.channel="Pochi la Biashara";
   String date=capture("(?:^|[. ])on (\\d{1,2}/\\d{1,2}/\\d{2,4} at \\d{1,2}:\\d{2} [AP]M)",text);
   if(!date.isEmpty())try{
     java.text.SimpleDateFormat format=new java.text.SimpleDateFormat("d/M/yy 'at' h:mm a",Locale.US);
     format.setLenient(false);
     format.setTimeZone(java.util.TimeZone.getTimeZone("Africa/Nairobi"));
     if(d.provider.equals("M-PESA")||d.provider.equals("M-Shwari")||d.provider.equals("KCB M-PESA"))d.time=format.parse(date).getTime();
   }catch(Exception ignored){}
   return Double.parseDouble(d.amount)>0?d:null;
 }
}
