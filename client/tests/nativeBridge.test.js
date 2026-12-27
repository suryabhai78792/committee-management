import test from 'node:test';
import assert from 'node:assert/strict';
import {capabilities,statusSession} from '../src/universal-ui/nativeBridge.js';

test('web and unavailable bars need no plugins',()=>{
    assert.equal(capabilities().platform,'web');
    for(const host of [undefined,{Capacitor:{getPlatform:()=> 'android',isPluginAvailable:()=>false}}]){
        const session=statusSession(host);
        session.update(1);
        session.restore();
        assert.equal(session.native,false);
    }
});
test('contrast hysteresis, resume and restoration dispose the native listener',async()=>{
    const calls=[];
    let notify,removed=0;
    const host={style:'LIGHT',Capacitor:{getPlatform:()=> 'android',isPluginAvailable:()=>true},
        SystemBarType:{StatusBar:'status'},
        SystemBars:{async setStyle({style,bar}){assert.equal(bar,'status');calls.push(style)}},
        App:{async addListener(_,fn){notify=fn;return {remove(){removed++}}}}};
    const session=statusSession(host);
    for(const p of [0,0,.2,.39,.34,.36,.31,1,.29])session.update(p);
    assert.deepEqual(calls,['DARK','LIGHT','DARK']);
    notify({isActive:true});
    session.restore();
    session.restore();
    notify({isActive:true});
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(calls,['DARK','LIGHT','DARK','DARK','LIGHT']);
    assert.equal(removed,1);
});
