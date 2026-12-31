package com.committee.management.review;

import static org.junit.Assert.*;
import android.content.Context;
import android.content.pm.PackageManager;
import android.util.Base64;
import android.os.SystemClock;
import android.provider.Settings;
import androidx.test.platform.app.InstrumentationRegistry;
import java.security.SecureRandom;
import java.util.UUID;
import org.json.JSONObject;
import org.junit.Test;

public class EnrollmentHardwareTest {
    private static final class Fixture implements DeviceVault.Enrollment {
        byte[] tag;
        public String liveBinding(){return "test-only";}
        public boolean authenticAndCurrent(OfflineGate.Window window){return true;}
        public byte[] protectedTag(){return tag;}
    }
    @Test public void limitedHardwareAttempts() throws Exception {
        Context context=InstrumentationRegistry.getInstrumentation().getTargetContext();
        int boot=Settings.Global.getInt(context.getContentResolver(),Settings.Global.BOOT_COUNT,-1);
        long now=System.currentTimeMillis();
        OfflineGate.Window window=new OfflineGate.Window("test-only",now,now+60000,
            SystemClock.elapsedRealtime(),now,boot,3);
        SecureRandom random=new SecureRandom();
        for(boolean correct:new boolean[]{true,false}){
            Fixture fixture=new Fixture();
            String id=UUID.randomUUID().toString();
            DeviceVault vault=new DeviceVault(context,fixture,id);
            byte[] entry=new byte[6];
            for(int i=0;i<entry.length;i++)entry[i]=(byte)('0'+random.nextInt(10));
            try{
                fixture.tag=vault.provision(window,entry.clone());
                if(!correct)for(int i=0;i<3;i++){
                    byte[] wrong=entry.clone();
                    wrong[0]=(byte)(wrong[0]=='0'?'1':'0');
                    assertFalse(OfflineGate.verify(new DeviceVault(context,fixture,id),window,wrong));
                }
                assertEquals(correct,OfflineGate.verify(new DeviceVault(context,fixture,id),window,entry.clone()));
            }finally{
                vault.revoke();
                java.util.Arrays.fill(entry,(byte)0);
            }
        }
    }
    private static String challenge(){
        byte[] value=new byte[32];
        new SecureRandom().nextBytes(value);
        return Base64.encodeToString(value,Base64.NO_PADDING|Base64.NO_WRAP|Base64.URL_SAFE);
    }
    @Test public void hardwareIdentityAndRemoval() throws Exception {
        Context context=InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertTrue(context.getPackageManager().hasSystemFeature(PackageManager.FEATURE_KEYSTORE_LIMITED_USE_KEY));
        String slot=UUID.randomUUID().toString();
        EnrollmentIdentity identity=new EnrollmentIdentity(slot);
        try {
            JSONObject first=identity.prove(challenge(),true);
            JSONObject second=new EnrollmentIdentity(slot).prove(challenge(),false);
            assertTrue(first.getJSONArray("chain").length()>1);
            assertEquals(first.getJSONArray("chain").getString(0),second.getJSONArray("chain").getString(0));
            assertNotEquals(first.getString("signature"),second.getString("signature"));
        } finally {
            identity.remove();
        }
        try { identity.prove(challenge(),false); fail("Removed identity accepted"); }
        catch (SecurityException expected) { /* expected */ }
    }
}
