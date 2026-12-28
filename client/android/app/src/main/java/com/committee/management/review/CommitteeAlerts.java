package com.committee.management.review;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name="CommitteeAlerts", permissions={
    @Permission(alias="alerts", strings={Manifest.permission.POST_NOTIFICATIONS})
})
public class CommitteeAlerts extends Plugin {
    private static final String CHANNEL = "committee";
    private static final String OPEN = "com.committee.management.review.NOTIFICATIONS";

    private boolean allowed() {
        return Build.VERSION.SDK_INT < 33 || getPermissionState("alerts") == PermissionState.GRANTED;
    }

    @PluginMethod
    public void enable(PluginCall call) {
        if (!allowed()) requestPermissionForAlias("alerts", call, "permissionResult");
        else permissionResult(call);
    }

    @PermissionCallback
    private void permissionResult(PluginCall call) {
        JSObject result = new JSObject();
        result.put("allowed", allowed() && getContext().getSystemService(NotificationManager.class).areNotificationsEnabled());
        call.resolve(result);
    }

    @PluginMethod
    public void alert(PluginCall call) {
        NotificationManager manager = getContext().getSystemService(NotificationManager.class);
        if (allowed() && manager.areNotificationsEnabled()) {
            if (Build.VERSION.SDK_INT >= 26) {
                manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Committee updates",
                    NotificationManager.IMPORTANCE_DEFAULT));
            }
            Intent intent = new Intent(getContext(), MainActivity.class).setAction(OPEN);
            PendingIntent tap = PendingIntent.getActivity(getContext(), 0, intent,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            manager.notify(14, new NotificationCompat.Builder(getContext(), CHANNEL)
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle("Committee Management").setContentText("Open Notifications for an update")
                .setVisibility(NotificationCompat.VISIBILITY_SECRET)
                .setAutoCancel(true).setContentIntent(tap).build());
        }
        call.resolve();
    }

    private void route(Intent intent) {
        if (intent != null && OPEN.equals(intent.getAction())) {
            intent.setAction(null);
            notifyListeners("open", new JSObject(), true);
        }
    }

    @Override protected void handleOnNewIntent(Intent intent) { route(intent); }
    @Override protected void handleOnResume() { route(getActivity().getIntent()); }
}
