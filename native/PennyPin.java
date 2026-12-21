package com.paytin.budget;

import android.content.*;
import android.location.*;
import android.net.*;
import android.os.*;
import org.json.*;

// One short request per fresh draft. Never follow the device between payments.
final class PennyPin {
 static boolean granted(Context c){
   return c.checkSelfPermission("android.permission.ACCESS_FINE_LOCATION")==0 &&
     (Build.VERSION.SDK_INT<29 || c.checkSelfPermission("android.permission.ACCESS_BACKGROUND_LOCATION")==0);
 }
 static boolean online(Context c){
   ConnectivityManager m=c.getSystemService(ConnectivityManager.class);
   NetworkCapabilities n=m.getNetworkCapabilities(m.getActiveNetwork());
   return n!=null&&n.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
 }
 static void capture(Context c,SharedPreferences p,String id,long time){
   if(!p.getBoolean("pins",false)||Math.abs(System.currentTimeMillis()-time)>120000L)return;
   try{
     if(!granted(c)||!online(c))return;
     LocationManager manager=c.getSystemService(LocationManager.class);
     String provider=Build.VERSION.SDK_INT>=31&&manager.isProviderEnabled("fused")?"fused":
       manager.isProviderEnabled("gps")?"gps":"network";
     for(String source:manager.getProviders(true)){
       Location last=manager.getLastKnownLocation(source);
       if(save(c,p,id,time,last))return;
     }
     if(Build.VERSION.SDK_INT>=30){
       CancellationSignal cancel=new CancellationSignal();
       new Handler(Looper.getMainLooper()).postDelayed(cancel::cancel,8000);
       manager.getCurrentLocation(provider,cancel,c.getMainExecutor(),fix->save(c,p,id,time,fix));
     }
   }catch(RuntimeException ignored){}
 }
 static boolean save(Context c,SharedPreferences p,String id,long time,Location fix){
   if(fix==null||!fix.hasAccuracy()||fix.getAccuracy()>100||
      Math.abs(fix.getTime()-time)>120000L||Math.abs(System.currentTimeMillis()-fix.getTime())>30000L)return false;
   try{
     synchronized(PennyListener.class){
       if(!p.getBoolean("on",false)||!p.getBoolean("pins",false)||!granted(c)||!online(c))return false;
       JSONArray list=new JSONArray(p.getString("queue","[]"));
       for(int i=0;i<list.length();i++){
         JSONObject draft=list.getJSONObject(i);
         if(!id.equals(draft.optString("id")))continue;
         draft.put("purchasePin",new JSONArray().put(Math.round(fix.getLatitude()*10000)/10000d)
           .put(Math.round(fix.getLongitude()*10000)/10000d));
         p.edit().putString("queue",list.toString()).apply();

         return true;
       }
     }
   }catch(Exception ignored){}
   return false;
 }
}
