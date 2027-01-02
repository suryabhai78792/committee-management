package com.committee.management.review;

import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

public final class OfflineGateTest {
    static final long DAY=86_400_000L;
    static final OfflineGate.Window grant=new OfflineGate.Window("fixture",1,DAY+1,100,200,2,3);
    static void check(boolean result) { if(!result)throw new AssertionError(); }
    static byte[] entry(){
        byte[] data=new byte[6];
        java.util.Arrays.fill(data,(byte)'1');
        return data;
    }
    static final class Fake implements OfflineGate.Vault {
        final AtomicInteger spent;
        boolean active=true,correct=false;
        Fake(AtomicInteger spent){this.spent=spent;}
        public boolean current(OfflineGate.Window window){
            return active&&window.accepts("fixture",101,201,2);
        }
        public boolean reserve(OfflineGate.Window window){
            if(spent.get()>=window.attempts())return false;
            spent.incrementAndGet();
            return true;
        }
        public boolean matches(byte[] pin){return correct;}
    }
    public static void main(String[] args) throws Exception {
        check(grant.accepts("fixture",101,201,2));
        check(!grant.accepts("fixture",100+DAY,201,2));
        check(!grant.accepts("fixture",101,199,2));
        check(!grant.accepts("fixture",99,201,2));
        check(!grant.accepts("fixture",101,201,3));
        check(!grant.accepts("other",101,201,2));
        var snapshot=grant.snapshot("snapshot-until-revalidation-v2","fixture",101,201,2);
        check(snapshot.accepts("fixture",100+30*DAY,200+30*DAY,2));
        check(!snapshot.accepts("other",100+30*DAY,200+30*DAY,2));
        check(!snapshot.accepts("fixture",100+DAY,199,2));
        check(!snapshot.accepts("fixture",99,201,2));
        check(!snapshot.accepts("fixture",101,201,3));
        try {
            grant.snapshot("snapshot-until-revalidation-v2","fixture",100+DAY,200+DAY,2);
            throw new AssertionError();
        } catch(IllegalStateException expected) {}
        check(!OfflineGate.verify(null,grant,entry()));
        Fake ok=new Fake(new AtomicInteger());
        ok.correct=true;
        byte[] input=entry();
        check(OfflineGate.verify(ok,grant,input)&&java.util.Arrays.equals(input,new byte[6]));
        ok.active=false;
        check(!OfflineGate.verify(ok,grant,entry()));
        AtomicInteger persistent=new AtomicInteger();
        check(!OfflineGate.verify(new Fake(persistent),grant,entry()));
        try(var pool=Executors.newFixedThreadPool(8)){
            var work=new java.util.ArrayList<Future<Boolean>>();
            for(int i=0;i<20;i++)work.add(pool.submit(()->OfflineGate.verify(new Fake(persistent),grant,entry())));
            for(var result:work)check(!result.get());
        }
        check(persistent.get()==3);
        Fake restart=new Fake(persistent);
        restart.correct=true;
        check(!OfflineGate.verify(restart,grant,entry()));
        System.out.println("PASS JVM policy only. Expiry, rollback, reboot, binding, denial, simulated verifier and concurrent reservations.");
    }
}
