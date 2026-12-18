package app.ascend.desktop;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // App-local plugin: hands a verified APK to Android's installer (docs/UPDATES.md).
        // Registration must happen before super.onCreate so the bridge sees it.
        registerPlugin(ApkInstallerPlugin.class);
        registerPlugin(UpdateNotificationsPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
