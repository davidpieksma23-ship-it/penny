package com.paytin.budget;
import java.util.regex.*;
class TransactionParser {
 static final Pattern AMOUNT=Pattern.compile("(?i)\\b(KSHS?|KES|USD|UGX|TZS|NGN|ZAR|GHS|GBP|EUR|INR|AUD|CAD)\\.?\\s*((?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)(?:\\.[0-9]{1,2})?)(?![0-9]|[.,][0-9])");
 static String parse(String pkg,String sender,String body){
 if(!pkg.equals("com.safaricom.mpesa.lifestyle")&&
 !(pkg.matches("com\\.(google\\.android\\.apps\\.messaging|android\\.mms|samsung\\.android\\.messaging)")&&sender.matches("(?i)(M-?PESA|KCB|KCB BANK|EQUITY|NCBA|CO-?OPBANK|AIRTELMONEY|FAMILYBANK)")))return null;
 if(body.length()>2000||Pattern.compile("(?i)\\b(otp|pin|verification|code|password|request|failed|reversed|declined|pending|attempt|unsuccessful)\\b").matcher(body).find())return null;
 Matcher m=AMOUNT.matcher(body);
 if(!m.find())return null;
 String before=body.substring(0,m.start()).trim().toLowerCase(java.util.Locale.ROOT),after=body.substring(m.end()).trim().toLowerCase(java.util.Locale.ROOT);
 if(before.contains("balance"))return null;
 boolean in=before.matches("(?s).*(received|credited)( with| of)?$")||after.matches("(?s)^(received|credited)\\b.*");
 if(!in&&!before.matches("(?s).*(sent|paid|withdrawn|debited|spent)( with| of)?$")&&!after.matches("(?s)^(sent|paid|withdrawn|debited|spent)\\b.*"))return null;
 String currency=m.group(1).toUpperCase(java.util.Locale.ROOT);
 return (currency.startsWith("KSH")?"KES":currency)+"|"+m.group(2).replace(",","")+"|"+in;
 }
}
