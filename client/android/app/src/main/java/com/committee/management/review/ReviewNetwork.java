package com.committee.management.review;

import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ReviewNetwork")
public class ReviewNetwork extends Plugin {
    private ConnectivityManager manager;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable publish = () -> notifyListeners("change", snapshot());
    private void schedule() {
        main.removeCallbacks(publish);
        main.postDelayed(publish, 300);
    }
    private final ConnectivityManager.NetworkCallback callback = new ConnectivityManager.NetworkCallback() {
        @Override public void onAvailable(Network network) { schedule(); }
        @Override public void onLost(Network network) { schedule(); }
        @Override public void onCapabilitiesChanged(Network network, NetworkCapabilities caps) { schedule(); }
    };

    private JSObject snapshot() {
        NetworkCapabilities caps = manager.getNetworkCapabilities(manager.getActiveNetwork());
        JSObject status = new JSObject();
        status.put("online", caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED));
        return status;
    }

    @Override public void load() {
        manager = getContext().getSystemService(ConnectivityManager.class);
        manager.registerDefaultNetworkCallback(callback);
    }
    @PluginMethod public void read(PluginCall call) { call.resolve(snapshot()); }
    @Override protected void handleOnResume() { schedule(); }
    @Override protected void handleOnDestroy() {
        manager.unregisterNetworkCallback(callback);
        main.removeCallbacks(publish);
    }
}
