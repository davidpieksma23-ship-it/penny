package com.paytin.budget;
class ReceiptTest {
 public static void main(String[] args) {
  var p=TransactionParser.draft("MPESA","ABCD123456 Confirmed. Ksh800.00 sent to JOHN EXAMPLE 0700000000 on 17/12/26 at 7:52 PM. New M-PESA balance is Ksh0.00. Transaction cost, Ksh13.00.",1);
  var f=TransactionParser.draft("MPESA","ABCD123456 Confirmed. Fuliza M-PESA amount is Ksh 47.89. Access Fee charged Ksh 0.48. Total Fuliza M-PESA outstanding amount is Ksh48.37 due on 16/01/27. To check daily charges, Dial *334#",2);
  var z=TransactionParser.draft("ZIIDI","You have successfully invested Ksh. 13,000.00 of transaction code ABC1234567. Your ZIIDI balance is Ksh. 24,000.88",3);
  var w=TransactionParser.draft("ZIIDI","You have successfully withdrawn Ksh. 1,177.00 of transaction code ABC1234568. Your ZIIDI balance is Ksh. 11,000.88.",4);
  assert p.fee.equals("13.00")&&p.amount.equals("800.00")&&p.time>1&&p.party.equals("John Example");
  assert !p.reference.isEmpty()&&p.reference.equals(f.reference)&&f.fee.equals("0.48")&&f.due.equals("16/01/27")&&f.outstanding.equals("48.37");
  assert z.kind.equals("invest")&&z.amount.equals("13000.00")&&z.savingsBalance.equals("24000.88")&&z.reference.equals("ABC1234567");
  assert w.kind.equals("withdraw")&&w.amount.equals("1177.00");
  assert TransactionParser.draft("KCB","Account credited with KES 1500. Balance KES 2200",1).kind.equals("income");
  assert TransactionParser.draft("Bank","OTP for payment of KES 100",1)==null;
  String ten="XY12345678 Confirmed. Ksh10.00 sent to LUCY NG'ANG'A 0700000000 on 17/12/26 at 10:00 PM. New M-PESA balance is Ksh0.00. Transaction cost, Ksh0.00.";
  var latest=TransactionParser.draft("MPESA","ABCD123456 Confirmed. Ksh800.00 sent to JOHN EXAMPLE 0700000000. "+ten,3);
  assert latest.amount.equals("10.00")&&latest.fee.equals("0.00")&&latest.party.equals("Lucy Ng'ang'a")&&latest.reference.equals("XY12345678")&&latest.time>p.time;
  assert latest.channel.equals("Send Money");
  var gift=TransactionParser.draft("MPESA","AA12345678 Confirmed. You have received Ksh5,000.00 from MARY DOE 254700000000 on 17/12/26 at 10:30 PM. New M-PESA balance is Ksh5,000.00.",5);
  assert gift.party.equals("Mary Doe")&&gift.kind.equals("income")&&gift.amount.equals("5000.00");
  var shop=TransactionParser.draft("MPESA","BB12345678 Confirmed. Ksh140.00 paid to SUN & MOON STORE on 17/12/26 at 8:00 PM.",6);
  assert shop.party.equals("Sun & Moon Store")&&shop.channel.equals("Buy Goods and Services");
  var pochi=TransactionParser.draft("MPESA","CC12345678 Confirmed. Ksh300.00 sent to 0700000000 JANE DOE via Pochi la Biashara on 17/12/26 at 8:30 PM.",7);
  assert pochi.party.equals("Jane Doe")&&pochi.channel.equals("Pochi la Biashara");
  assert TransactionParser.draft("MPESA","DD12345678 Confirmed. Ksh50 paid to POWER for account 123456",8).channel.equals("PayBill");
  System.out.println("Receipt samples passed");
 }
}
