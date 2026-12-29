package com.paytin.budget;

import android.content.*;
import android.location.*;
import android.net.*;
import android.os.*;
import org.json.*;

// A payment fix and one optional movement check. Foreground eligibility never survives process death.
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
     if(best!=null&&best.getAccuracy()<=12&&System.currentTimeMillis()-best.getTime()<5000){update(c,p,id,"saved",best);return;}
     final Location fallback=best;
     update(c,p,id,"locating",null);
     Handler main=new Handler(Looper.getMainLooper());
     // Listen on several providers because indoors GPS alone often times out.
     class Request implements LocationListener,Runnable{
       boolean done; Location candidate=fallback;
       void finish(Location fix){
         if(done)return;
         done=true;
         main.removeCallbacks(this);
         try{manager.removeUpdates(this);}catch(RuntimeException ignored){}
         update(c,p,id,fix==null?"unavailable":"saved",fix);
       }
       public void run(){finish(usable(candidate,time)?candidate:null);}
       public void onLocationChanged(Location fix){if(usable(fix,time)){
         if(candidate==null||candidate.getAccuracy()>fix.getAccuracy())candidate=fix;
         if(fix.getAccuracy()<=12)finish(fix);
       }}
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
           else {
             draft.put("purchasePin",new JSONArray().put(Math.round(fix.getLatitude()*1000000)/1000000d)
               .put(Math.round(fix.getLongitude()*1000000)/1000000d)).put("pinAccuracy",Math.ceil(fix.getAccuracy()));
             if(draft.optBoolean("smartPlace")&&fix.getAccuracy()<=35&&
                 Math.abs(fix.getTime()-draft.optLong("receivedAt"))<=15000&&eligible(c,p)){
               draft.put("checkingPlace",true);
               Context app=c.getApplicationContext();
               new Handler(Looper.getMainLooper()).postDelayed(()->second(app,p,id,fix),50000);
               if(Geocoder.isPresent())new Thread(()->{
                 try{
                   if(!pending(app,p,id))return;
                   java.util.List<Address> results=new Geocoder(app).getFromLocation(fix.getLatitude(),fix.getLongitude(),1);
                   if(results==null||results.isEmpty())return;
                   String name=results.get(0).getFeatureName();
                   if(name!=null&&name.length()<=80&&!name.matches("[0-9]+"))patch(app,p,id,"nearbyPlace",name);
                 }catch(Exception ignored){}
               }).start();
             }
           }
         }
         draft.put("pinState",state).put("pinUpdated",System.currentTimeMillis());
         p.edit().putString("queue",list.toString()).apply();
         return;
       }
     }
   }catch(Exception ignored){}
 }

 static boolean eligible(Context c,SharedPreferences p){
   return p.getBoolean("smartPlaces",false)&&allowed(c,p);
 }
 static boolean pending(Context c,SharedPreferences p,String id){
   return patch(c,p,id,null,null);
 }
 static boolean patch(Context c,SharedPreferences p,String id,String key,Object value){
   synchronized(PennyListener.class){
     try{
       if(!eligible(c,p))return false;
       JSONArray list=new JSONArray(p.getString("queue","[]"));
       for(int i=0;i<list.length();i++){
         JSONObject d=list.getJSONObject(i);
         if(!id.equals(d.optString("id"))||!d.optBoolean("checkingPlace")||
             System.currentTimeMillis()-d.optLong("receivedAt")>70000)continue;
         if(key!=null){
           d.put(key,value);
           if(key.equals("motionMeters"))d.put("checkingPlace",false);
           p.edit().putString("queue",list.toString()).apply();
         }
         return true;
       }
     }catch(Exception ignored){}
     return false;
   }
 }
 static void second(Context c,SharedPreferences p,String id,Location first){
   if(!pending(c,p,id))return;
   LocationManager manager=c.getSystemService(LocationManager.class);
   Handler main=new Handler(Looper.getMainLooper());
   long started=System.currentTimeMillis();
   class Check implements LocationListener,Runnable{
     boolean done;
     public void run(){
       done=true;
       main.removeCallbacks(this);
       try{manager.removeUpdates(this);}catch(RuntimeException ignored){}
     }
     public void onLocationChanged(Location next){
       if(done||!usable(next,started)||next.getAccuracy()>25||
           next.getTime()<started-3000||next.getTime()-first.getTime()<35000)return;
       run();
       // Retain only displacement, never the second coordinates.
       patch(c,p,id,"motionMeters",Math.round(first.distanceTo(next)));
     }
     public void onProviderEnabled(String name){}
     public void onProviderDisabled(String name){}
     public void onStatusChanged(String name,int status,Bundle extras){}
   }
   Check check=new Check();
   main.postDelayed(check,8000);
   for(String source:new String[]{"fused","gps","network"}){
     try{
       if(manager.isProviderEnabled(source)&&pending(c,p,id))
         manager.requestLocationUpdates(source,1000L,0f,check,Looper.getMainLooper());
     }catch(RuntimeException ignored){}
   }
 }
}
