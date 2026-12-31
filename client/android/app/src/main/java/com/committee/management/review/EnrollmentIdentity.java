package com.committee.management.review;

import android.os.Build;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyInfo;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.cert.Certificate;
import java.security.spec.ECGenParameterSpec;
import org.json.JSONArray;
import org.json.JSONObject;

/** Native only. No JS annotation, exported Activity or caller-selected algorithm. */
final class EnrollmentIdentity {
    private static final int URL = Base64.URL_SAFE | Base64.NO_PADDING | Base64.NO_WRAP;
    private final String alias;
    private final KeyStore keys;
    EnrollmentIdentity(String slot) throws Exception {
        if (!slot.matches("[a-f0-9-]{36}")) throw new IllegalArgumentException();
        alias = "committee.identity." + slot;
        keys = KeyStore.getInstance("AndroidKeyStore");
        keys.load(null);
    }
    synchronized JSONObject prove(String nonce, boolean enroll) throws Exception {
        if (Build.VERSION.SDK_INT < 31 || nonce == null || !nonce.matches("[A-Za-z0-9_-]{43}"))
            throw new SecurityException();
        byte[] challenge = Base64.decode(nonce, URL);
        if (challenge.length != 32 || !nonce.equals(Base64.encodeToString(challenge, URL)))
            throw new SecurityException();
        if (enroll) {
            if (keys.containsAlias(alias)) throw new SecurityException();
            KeyPairGenerator generator = KeyPairGenerator.getInstance("EC","AndroidKeyStore");
            generator.initialize(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_SIGN)
                .setAlgorithmParameterSpec(new ECGenParameterSpec("secp256r1"))
                .setDigests(KeyProperties.DIGEST_SHA256).setAttestationChallenge(challenge).build());
            generator.generateKeyPair();
        }
        PrivateKey key = (PrivateKey) keys.getKey(alias,null);
        if (key == null || key.getEncoded() != null) throw new SecurityException();
        int level = KeyFactory.getInstance("EC","AndroidKeyStore").getKeySpec(key,KeyInfo.class).getSecurityLevel();
        if (level != KeyProperties.SECURITY_LEVEL_STRONGBOX &&
            level != KeyProperties.SECURITY_LEVEL_TRUSTED_ENVIRONMENT) throw new SecurityException();
        Certificate[] certificates = keys.getCertificateChain(alias);
        if (certificates == null || certificates.length < 2 || certificates.length > 8)
            throw new SecurityException();
        JSONArray chain = new JSONArray();
        for (Certificate c : certificates) chain.put(Base64.encodeToString(c.getEncoded(), Base64.NO_WRAP));
        Signature signature = Signature.getInstance("SHA256withECDSA");
        signature.initSign(key);
        signature.update(("committee.android.enrollment.v1:" + nonce).getBytes(StandardCharsets.US_ASCII));
        return new JSONObject().put("nonce",nonce).put("chain",chain)
            .put("signature",Base64.encodeToString(signature.sign(), URL));
    }
    synchronized void remove() throws Exception {
        keys.deleteEntry(alias);
    }
}
