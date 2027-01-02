package com.committee.management.review;

import java.util.Arrays;

/** Native-only policy. No WebView-callable PIN checker. */
final class OfflineGate {
    static final int LIMIT = 3; // Existing online policy is stricter than five.
    private static final long LEGACY_DAY = 86_400_000L;
    private static final Object SERIAL = new Object();

    record Window(String binding, long issued, long expires, long startElapsed,
                  long startWall, int boot, int attempts, boolean trustedSnapshot) {
        Window(String binding,long issued,long expires,long startElapsed,long startWall,int boot,int attempts){
            this(binding,issued,expires,startElapsed,startWall,boot,attempts,false);
        }
        // Only the native enrollment verifier may promote an authenticated
        // snapshot while the signed delivery window is still open.
        Window snapshot(String policy,String current,long elapsed,long wall,int bootNow){
            if(trustedSnapshot || !"snapshot-until-revalidation-v2".equals(policy) ||
                !accepts(current,elapsed,wall,bootNow))throw new IllegalStateException();
            return new Window(binding,issued,expires,startElapsed,startWall,boot,attempts,true);
        }
        boolean accepts(String current, long elapsed, long wall, int bootNow) {
            if (binding == null || binding.isEmpty() || !binding.equals(current) ||
                boot < 0 || bootNow != boot || startElapsed < 0 || elapsed < startElapsed ||
                startWall <= 0 || wall < startWall || issued <= 0 || expires <= issued ||
                attempts < 1 || attempts > LIMIT) return false;
            // Start at the request, before the server issued the grant. Clock
            // changes cannot lengthen it. No trusted elapsed clock across boots.
            if(trustedSnapshot)return true;
            long lifetime = Math.min(LEGACY_DAY, expires - issued);
            return elapsed - startElapsed < lifetime && wall - startWall < lifetime;
        }
    }

    interface Vault {
        // Load authenticated state for the current enrollment only. Missing,
        // revoked or superseded state is a hard denial.
        boolean current(Window grant);
        // Must reserve before evaluating a PIN, including on process death.
        boolean reserve(Window grant);
        boolean matches(byte[] pin) throws Exception;
    }

    static boolean verify(Vault vault, Window grant, byte[] pin) {
        try {
            synchronized (SERIAL) {
                if (grant == null || vault == null || pin == null || pin.length != 6) return false;
                for (byte b : pin) if (b < '0' || b > '9') return false;
                return vault.current(grant) && vault.reserve(grant) &&
                    vault.matches(pin) && vault.current(grant);
            }
        } catch (Exception unavailable) {
            return false;
        } finally {
            if (pin != null) Arrays.fill(pin, (byte) 0);
        }
    }
}
