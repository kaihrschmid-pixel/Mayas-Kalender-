package de.farbkalender.app;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Opens the phone settings the reminders depend on, so the setup happens from inside the app. */
@CapacitorPlugin(name = "Setup")
public class SetupPlugin extends Plugin {

    private String pkg() { return getContext().getPackageName(); }

    @PluginMethod
    public void status(PluginCall call) {
        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        String m = (Build.MANUFACTURER + " " + Build.BRAND).toLowerCase();
        JSObject r = new JSObject();
        r.put("battery", pm != null && pm.isIgnoringBatteryOptimizations(pkg()));
        r.put("xiaomi", m.contains("xiaomi") || m.contains("redmi") || m.contains("poco"));
        r.put("model", Build.MANUFACTURER + " " + Build.MODEL);
        r.put("android", Build.VERSION.RELEASE);
        call.resolve(r);
    }

    /** System dialog "Im Hintergrund ausführen erlauben?" – one tap. */
    @PluginMethod
    public void battery(PluginCall call) {
        Intent i = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + pkg()));
        if (!open(i)) open(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
        call.resolve();
    }

    /** Xiaomi: the autostart list; elsewhere (or if that fails) the app's info page. */
    @PluginMethod
    public void autostart(PluginCall call) {
        Intent i = new Intent().setComponent(new ComponentName("com.miui.securitycenter",
            "com.miui.permcenter.autostart.AutoStartManagementActivity"));
        if (!open(i)) open(appInfo());
        call.resolve();
    }

    @PluginMethod
    public void appInfo(PluginCall call) {
        open(appInfo());
        call.resolve();
    }

    private Intent appInfo() {
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg()));
    }

    private boolean open(Intent i) {
        try {
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(i);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
