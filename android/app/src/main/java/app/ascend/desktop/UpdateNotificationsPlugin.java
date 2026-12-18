package app.ascend.desktop;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Local tray alert only. Never checks a release feed or installs an APK. */
@CapacitorPlugin(
    name = "UpdateNotifications",
    permissions = @Permission(alias = "display", strings = { Manifest.permission.POST_NOTIFICATIONS })
)
public class UpdateNotificationsPlugin extends Plugin {
    private static final String CHANNEL = "ascend-apk-updates";
    private static final int NOTIFICATION_ID = 5118;

    private boolean allowed(NotificationManager manager) {
        return manager != null && manager.areNotificationsEnabled()
            && (Build.VERSION.SDK_INT < 33 || getPermissionState("display") == PermissionState.GRANTED);
    }

    @PluginMethod
    public void requestDisplay(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("display") != PermissionState.GRANTED) {
            requestPermissionForAlias("display", call, "displayResult");
        } else {
            displayResult(call);
        }
    }

    @PermissionCallback
    private void displayResult(PluginCall call) {
        JSObject result = new JSObject();
        result.put("allowed", allowed(getContext().getSystemService(NotificationManager.class)));
        call.resolve(result);
    }

    @PluginMethod
    public void post(PluginCall call) {
        String version = call.getString("version");
        NotificationManager manager = getContext().getSystemService(NotificationManager.class);
        JSObject result = new JSObject();
        result.put("posted", false);
        if (version == null || !version.matches("[0-9]{1,9}\\.[0-9]{1,9}\\.[0-9]{1,9}") || !allowed(manager)) {
            call.resolve(result);
            return;
        }

        try {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "ASCEND updates", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("New Android releases for ASCEND");
            manager.createNotificationChannel(channel);
            NotificationChannel configured = manager.getNotificationChannel(CHANNEL);
            if (configured != null && configured.getImportance() == NotificationManager.IMPORTANCE_NONE) {
                call.resolve(result);
                return;
            }
            Intent tap = new Intent(Intent.ACTION_VIEW, Uri.parse("ascend://updates"), getContext(), MainActivity.class);
            tap.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            PendingIntent target = PendingIntent.getActivity(
                getContext(), NOTIFICATION_ID, tap, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            Notification notice = new Notification.Builder(getContext(), CHANNEL)
                .setSmallIcon(android.R.drawable.stat_sys_download_done)
                .setContentTitle("New ASCEND update available")
                .setContentText("ASCEND " + version + " is ready to download.")
                .setContentIntent(target)
                .setAutoCancel(true)
                .setOnlyAlertOnce(true)
                .build();
            manager.notify(NOTIFICATION_ID, notice);
            result.put("posted", true);
        } catch (RuntimeException ignored) {
            // Permission can be revoked between the check and notify; do not break app startup.
        }
        call.resolve(result);
    }
}
