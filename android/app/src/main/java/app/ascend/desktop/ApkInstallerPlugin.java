package app.ascend.desktop;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;

/**
 * Tier B of the update system (docs/UPDATES.md): hand a downloaded, SHA-256
 * checked APK to Android's own installer. Android never installs silently for a
 * sideloaded app, so the user confirms once in the system dialog. The first time,
 * Android also asks them to allow "install unknown apps" for ASCEND; this plugin
 * opens that settings page instead of failing with nothing on screen.
 */
@CapacitorPlugin(name = "ApkInstaller")
public class ApkInstallerPlugin extends Plugin {

    @PluginMethod
    public void install(PluginCall call) {
        String path = call.getString("path");
        if (path == null || path.isEmpty()) {
            call.reject("No APK path was given.");
            return;
        }

        // Filesystem writes the download under the app cache directory, and the
        // FileProvider entry for that folder is in res/xml/file_paths.xml.
        File file = new File(getContext().getCacheDir(), path);
        if (!file.exists()) {
            call.reject("The downloaded APK is not there any more.");
            return;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent settings = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName())
            );
            settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(settings);
            call.reject("Allow ASCEND to install unknown apps, then tap Install again.", "permission");
            return;
        }

        try {
            Uri uri = FileProvider.getUriForFile(
                getContext(),
                getContext().getPackageName() + ".fileprovider",
                file
            );
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(uri, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve(new JSObject());
        } catch (Exception error) {
            call.reject("Android could not open the installer: " + error.getMessage());
        }
    }
}
