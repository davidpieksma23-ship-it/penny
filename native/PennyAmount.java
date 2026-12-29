package com.paytin.budget;

import android.app.*;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.*;
import android.view.*;
import android.widget.*;
import org.json.JSONObject;
import java.util.*;

public final class PennyAmount extends Activity {
 static SharedPreferences store(Context c){return c.getSharedPreferences("amount_check",Context.MODE_PRIVATE);}
 private int dp(int size){return Math.round(size*getResources().getDisplayMetrics().density);}
 private TextView label(String text,int size,boolean bold){
   TextView t=new TextView(this);
   t.setText(text);
   t.setTextSize(size);
   t.setTextColor(0xff281d19);
   if(bold)t.setTypeface(Typeface.DEFAULT_BOLD);
   t.setPadding(0,dp(6),0,dp(6));
   return t;
 }
 @Override protected void onCreate(Bundle saved){
   super.onCreate(saved);
   setResult(RESULT_CANCELED);
   getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
   if(getSystemService(KeyguardManager.class).isDeviceLocked()){finish();return;}
   LinearLayout box=new LinearLayout(this);
   box.setOrientation(LinearLayout.VERTICAL);
   int pad=dp(20);
   box.setPadding(pad,pad,pad,pad);
   GradientDrawable paper=new GradientDrawable();
   paper.setColor(0xfffff7ec);
   paper.setCornerRadius(pad);
   box.setBackground(paper);
   getWindow().setBackgroundDrawableResource(android.R.color.transparent);
   ScrollView scroll=new ScrollView(this);
   scroll.addView(box);
   setContentView(scroll);
   getWindow().setLayout(Math.min(dp(380),getResources().getDisplayMetrics().widthPixels-dp(32)),WindowManager.LayoutParams.WRAP_CONTENT);
   box.addView(label("PENNY   /   BEFORE YOU SEND",13,true));
   try{
     String raw=store(this).getString("guardPlan","");
     if(raw.isEmpty())throw new IllegalStateException();
     JSONObject plan=new JSONObject(raw);
     String day=new java.text.SimpleDateFormat("yyyy-MM-dd",Locale.US).format(new Date());
     if(!day.equals(plan.getString("day")))throw new IllegalStateException();
     String currency=plan.getString("currency");
     long category=plan.getLong("category");
     long cash=plan.optLong("cash",-1);
     box.addView(label("Payment amount · "+currency,17,true));
     EditText input=new EditText(this);
     input.setSaveEnabled(false);
     input.setInputType(InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_FLAG_DECIMAL);
     input.setFilters(new InputFilter[]{new InputFilter.LengthFilter(14)});
     input.setTextSize(26);
     input.setHint("0.00");
     if(android.os.Build.VERSION.SDK_INT>=26)input.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
     box.addView(input);
     TextView result=label("",22,true);
     box.addView(result);
     box.addView(label("Compared with today’s last saved plan. Check the category and fees before sending.",14,false));
     input.addTextChangedListener(new TextWatcher(){
       public void beforeTextChanged(CharSequence s,int start,int count,int after){}
       public void onTextChanged(CharSequence s,int start,int before,int count){}
       public void afterTextChanged(Editable s){
         long amount=parse(s.toString());
         boolean over=amount>0&&((cash>=0&&amount>cash)||amount>category);
         result.setTextColor(over?0xffad1024:0xff33271f);
         result.setText(amount<=0?"Enter an amount only":cash>=0&&amount>cash?
           "STOP · Above spendable cash":amount>category?"STOP · No category has enough left":
           cash<0?"Cash balance unavailable":"Fits at least one category");
       }
     });
     String value="";
     Intent intent=getIntent();
     if(Intent.ACTION_PROCESS_TEXT.equals(intent.getAction())){
       CharSequence selection=intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT);
       intent.removeExtra(Intent.EXTRA_PROCESS_TEXT);
       if(selection!=null&&selection.length()<=14&&parse(selection.toString().trim())>0)value=selection.toString().trim();
     }
     input.setText(value);
     input.setSelection(value.length());
     if(value.isEmpty()){
       input.requestFocus();
       getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE|WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
     }
   }catch(Exception unavailable){
     box.addView(label("Open Penny Guard and enable Check before sending to refresh today’s plan.",18,true));
   }
   Button done=new Button(this);
   done.setText("Close");
   done.setOnClickListener(v->finish());
   box.addView(done);
 }
 private static long parse(String value){
   if(!value.matches("(?:[1-9][0-9]{0,7}|0|[1-9][0-9]?,[0-9]{3},[0-9]{3}|[1-9][0-9]{0,2},[0-9]{3})(?:[.][0-9]{1,2})?"))return -1;
   return new java.math.BigDecimal(value.replace(",","")).movePointRight(2).longValueExact();
 }
}
