package com.committee.management.review;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyInfo;
import android.security.keystore.KeyProperties;
import java.security.KeyStore;
import java.security.MessageDigest;
import javax.crypto.KeyGenerator;
import javax.crypto.Mac;
import javax.crypto.SecretKey;
import javax.crypto.SecretKeyFactory;

/** No plugin registration or JS key export. Only a trusted native enrollment
 * authority may install a grant. The application has no such issuer by default. */
final class DeviceVault implements OfflineGate.Vault {
    interface Enrollment {
        String liveBinding();
        boolean authenticAndCurrent(OfflineGate.Window grant);
        byte[] protectedTag();
    }
    private final Context context;
    private final Enrollment enrollment;
    private final SharedPreferences attempts;
    private final String alias;

    DeviceVault(Context context, Enrollment enrollment, String id) {
        if (!id.matches("[a-f0-9-]{36}")) throw new IllegalArgumentException();
        this.context = context.getApplicationContext();
        this.enrollment = enrollment;
        this.alias = "committee.offline." + id;
        this.attempts = this.context.getSharedPreferences("offline_attempts", Context.MODE_PRIVATE);
    }

    private boolean supported() {
        return Build.VERSION.SDK_INT >= 31 && context.getPackageManager()
            .hasSystemFeature(PackageManager.FEATURE_KEYSTORE_LIMITED_USE_KEY);
    }

    private static KeyStore store() throws Exception {
        KeyStore keys = KeyStore.getInstance("AndroidKeyStore");
        keys.load(null);
        return keys;
    }

    // One use for provisioning, then at most the server's remaining budget.
    // A restored preferences file cannot replenish hardware key usages.
    synchronized byte[] provision(OfflineGate.Window grant, byte[] verifiedPin) throws Exception {
        try {
            if (!current(grant) || store().containsAlias(alias) || attempts.contains(alias))
                throw new IllegalStateException();
            KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_HMAC_SHA256,"AndroidKeyStore");
            generator.init(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_SIGN)
                .setKeySize(256).setMaxUsageCount(1 + grant.attempts()).build());
            generator.generateKey();
            byte[] tag = mac(verifiedPin);
            if (!attempts.edit().putInt(alias,0).commit()) throw new IllegalStateException();
            return tag;
        } finally {
            if (verifiedPin != null) java.util.Arrays.fill(verifiedPin,(byte)0);
        }
    }

    private byte[] mac(byte[] input) throws Exception {
        SecretKey key = (SecretKey) store().getKey(alias,null);
        KeyInfo info = (KeyInfo) SecretKeyFactory.getInstance(key.getAlgorithm(),"AndroidKeyStore")
            .getKeySpec(key,KeyInfo.class);
        int security = info.getSecurityLevel();
        if ((security != KeyProperties.SECURITY_LEVEL_TRUSTED_ENVIRONMENT &&
            security != KeyProperties.SECURITY_LEVEL_STRONGBOX) ||
            info.getRemainingUsageCount() <= 0 || info.getRemainingUsageCount() > OfflineGate.LIMIT+1)
            throw new IllegalStateException();
        Mac hmac = Mac.getInstance("HmacSHA256");
        hmac.init(key);
        return hmac.doFinal(input);
    }

    public boolean current(OfflineGate.Window grant) {
        return supported() && enrollment != null && enrollment.authenticAndCurrent(grant) &&
            grant.accepts(enrollment.liveBinding(),SystemClock.elapsedRealtime(),System.currentTimeMillis(),
                Settings.Global.getInt(context.getContentResolver(),Settings.Global.BOOT_COUNT,-1));
    }
    public boolean reserve(OfflineGate.Window grant) {
        int spent = attempts.getInt(alias,-1);
        return spent >= 0 && spent < grant.attempts() &&
            attempts.edit().putInt(alias,spent+1).commit();
    }
    public boolean matches(byte[] pin) throws Exception {
        return MessageDigest.isEqual(mac(pin),enrollment.protectedTag());
    }
    void revoke() throws Exception {
        attempts.edit().putInt(alias,OfflineGate.LIMIT).commit();
        store().deleteEntry(alias);
    }
}
