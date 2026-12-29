package com.paytin.budget;

import android.app.PendingIntent;
import android.content.Intent;
import android.service.quicksettings.TileService;

public final class PennyGuardTile extends TileService {
 @Override public void onClick(){
   super.onClick();
   if(isLocked()){unlockAndRun(this::check);return;}
   check();
 }
 private void check(){
   Intent i=new Intent(this,PennyAmount.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
   if(android.os.Build.VERSION.SDK_INT>=34)
     startActivityAndCollapse(PendingIntent.getActivity(this,0,i,PendingIntent.FLAG_IMMUTABLE));
   else startActivityAndCollapse(i);
 }
}
