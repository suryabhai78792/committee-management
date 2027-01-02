import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {otpEngine,live,close} from '../universal-auth/inAppOtp.js';

const key=()=>randomBytes(32).toString('hex');
const challenge=()=>{
    const now=Date.now();
    return {actor:'admin',recipient:'recipient',subject:'user',target:'lookup',scope:'committee',
        request:'request',software:'myCommittee',purpose:'membership',terms:'100.00',
        issued:new Date(now),expires:new Date(now+300000),attempts:0,status:'pending'};
};
test('missing, malformed or reused keys disable delivery',()=>{
    const same=key();
    for(const keys of [[same,same],[undefined,key()],[key(),'short']])assert.throws(()=>otpEngine(keys));
});
test('only a live consented challenge can disclose or verify its bound secret',()=>{
    const engine=otpEngine([key(),key()]),r=challenge();
    engine.seal(r);
    assert.throws(()=>engine.reveal(r));
    r.consent=new Date();
    const code=engine.reveal(r);
    assert.ok(engine.verify(r,code));
    for(const field of ['actor','recipient','subject','target','scope','request','software','purpose','terms']){
        const changed={...r,[field]:'changed'};
        assert.ok(!engine.verify(changed,code));
        assert.throws(()=>engine.reveal(changed));
    }
    assert.ok(!live({...r,attempts:3}));
    assert.ok(!live({...r,expires:new Date(+r.expires+1)}));
    assert.ok(!live({...r,expires:new Date(Date.now()-1)}));
    close(r,'cancelled');
    assert.ok(!r.digest&&!r.box&&!engine.verify(r,code));
});
