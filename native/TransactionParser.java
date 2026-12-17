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
   return id.matches("MPESA|SAFARICOM|KCB(BANK|MPESA|KENYA)?|EQUITY(BANK|BCDC)?|EQUITEL|NCBA(BANK)?|COOPBANK|COOPERATIVEBANK|AIRTELMONEY|FAMILYBANK|ABSA(KE|BANK)?|STANBIC|STANCHART|DTB(KENYA)?|IMBANK|M(SHWARI|COOPCASH)|CREDITBANK|POSTBANK|SBMBANK");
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
   boolean in=before.matches(".*\\b(received|credited|credit|deposited|deposit|incoming transfer)( an amount| a sum)?( with| of| for| by| amount)?[:. -]*$")||after.matches("^(has been |was |successfully )?(received|credited|deposited)\\b.*");
   boolean out=before.matches(".*\\b(sent|paid|withdrawn|withdraw|withdrawal|debit|debited|spent|purchase|payment|transferred|transacted)( an amount| a sum)?( with| of| for| by| amount)?[:. -]*$")||after.matches("^(has been |was |successfully )?(sent|paid|withdrawn|debited|spent|transferred|used to buy)\\b.*");
   if(in==out)return null;
   String currency=m.group(1).toUpperCase(Locale.ROOT);
   return (currency.startsWith("KSH")?"KES":currency)+"|"+m.group(2).replace(",","")+"|"+in;
 }
}
