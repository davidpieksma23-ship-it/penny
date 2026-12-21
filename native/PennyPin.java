package com.paytin.budget;

import android.content.*;
import android.location.*;
import android.net.*;
import android.os.*;
import org.json.*;

// A single, bounded fix per payment. Foreground eligibility never survives process death.
final class PennyPin {
 static volatile boolean foreground;
 static boolean precise(Context c){
   return c.checkSelfPermission("android.permission.ACCESS_FINE_LOCATION")==0;
 }
 static boolean granted(Context c){
   return precise(c)&&(Build.VERSION.SDK_INT<29 ||
     c.checkSelfPermission("android.permission.ACCESS_BACKGROUND_LOCATION")==0);
 }
 static boolean allowed(Context c,SharedPreferences p){
   return p.getBoolean("on",false)&&((foreground&&precise(c))||(p.getBoolean("pins",false)&&granted(c)));
 }
 static boolean online(Context c){
   ConnectivityManager m=c.getSystemService(ConnectivityManager.class);
   NetworkCapabilities n=m.getNetworkCapabilities(m.getActiveNetwork());
   return n!=null&&n.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
 }
 static boolean usable(Location fix,long time){
   return fix!=null&&fix.hasAccuracy()&&fix.getAccuracy()<=100&&
     Math.abs(fix.getLatitude())<=85&&Math.abs(fix.getLongitude())<=180&&
     Math.abs(fix.getTime()-time)<=120000L&&Math.abs(System.currentTimeMillis()-fix.getTime())<=30000L;
 }
 static void capture(Context c,SharedPreferences p,String id,long time){
   try{
     if(!allowed(c,p)){update(c,p,id,"permission",null);return;}
     if(Math.abs(System.currentTimeMillis()-time)>120000L){update(c,p,id,"late",null);return;}
     if(!online(c)){update(c,p,id,"offline",null);return;}
     LocationManager manager=c.getSystemService(LocationManager.class);
     if(Build.VERSION.SDK_INT>=28&&!manager.isLocationEnabled()){update(c,p,id,"disabled",null);return;}
     Location best=null;
     for(String source:manager.getProviders(true)){
       try{
         Location last=manager.getLastKnownLocation(source);
         if(usable(last,time)&&(best==null||last.getAccuracy()<best.getAccuracy()))best=last;
       }catch(RuntimeException ignored){}
     }
     if(best!=null){update(c,p,id,"saved",best);return;}
     update(c,p,id,"locating",null);
     Handler main=new Handler(Looper.getMainLooper());
     // Listen on several providers because indoors GPS alone often times out.
     class Request implements LocationListener,Runnable{
       boolean done;
       void finish(Location fix){
         if(done)return;
         done=true;
         main.removeCallbacks(this);
         try{manager.removeUpdates(this);}catch(RuntimeException ignored){}
         update(c,p,id,fix==null?"unavailable":"saved",fix);
       }
       public void run(){finish(null);}
       public void onLocationChanged(Location fix){if(usable(fix,time))finish(fix);}
       public void onProviderEnabled(String name){}
       public void onProviderDisabled(String name){}
       public void onStatusChanged(String name,int status,Bundle extras){}
     }
     main.post(()->{
       Request request=new Request();
       main.postDelayed(request,8000);
       for(String source:new String[]{"fused","network","gps"}){
         try{
           if(!request.done&&allowed(c,p)&&manager.isProviderEnabled(source))
             manager.requestLocationUpdates(source,1000L,0f,request,Looper.getMainLooper());
         }catch(RuntimeException ignored){}
       }
     });
   }catch(RuntimeException ignored){update(c,p,id,"unavailable",null);}
 }
 static void update(Context c,SharedPreferences p,String id,String state,Location fix){
   try{
     synchronized(PennyListener.class){
       if(!p.getBoolean("on",false))return;
       JSONArray list=new JSONArray(p.getString("queue","[]"));
       for(int i=0;i<list.length();i++){
         JSONObject draft=list.getJSONObject(i);
         if(!id.equals(draft.optString("id"))||draft.has("purchasePin"))continue;
         if(fix!=null){
           if(!allowed(c,p))state="permission";
           else if(!online(c))state="offline";
           else draft.put("purchasePin",new JSONArray().put(Math.round(fix.getLatitude()*10000)/10000d)
             .put(Math.round(fix.getLongitude()*10000)/10000d));
         }
         draft.put("pinState",state).put("pinUpdated",System.currentTimeMillis());
         p.edit().putString("queue",list.toString()).apply();
         return;
       }
     }
   }catch(Exception ignored){}
 }
}
