package com.committee.management.review;

import android.util.Log;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ReviewStatusBar")
public class ReviewStatusBar extends Plugin {
    private boolean darkIcons = true;

    private void apply(String reason) {
        Window window = getActivity().getWindow();
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller.isAppearanceLightStatusBars() != darkIcons) {
            controller.setAppearanceLightStatusBars(darkIcons);
        }
        Log.d("ReviewStatusBar", reason + " darkIcons=" + darkIcons
            + " readback=" + controller.isAppearanceLightStatusBars());
    }

    @PluginMethod
    public void setIcons(PluginCall call) {
        Boolean requested = call.getBoolean("darkIcons");
        if (requested == null) {
            call.reject("Missing darkIcons");
            return;
        }
        getBridge().executeOnMainThread(() -> {
            darkIcons = requested;
            apply("bridge");
            call.resolve();
        });
    }

    @Override
    protected void handleOnResume() {
        getActivity().getWindow().getDecorView().post(() -> apply("resume"));
    }

    @Override
    protected void handleOnConfigurationChanged(android.content.res.Configuration config) {
        getActivity().getWindow().getDecorView().post(() -> apply("configuration"));
    }
}
