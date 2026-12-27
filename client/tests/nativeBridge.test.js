import test from 'node:test';
import assert from 'node:assert/strict';
import {capabilities,configureNative,statusSession} from '../src/universal-ui/nativeBridge.js';

test('web and unavailable bars need no plugins',()=>{
    assert.equal(capabilities().platform,'web');
    for(const host of [undefined,{Capacitor:{getPlatform:()=> 'android',isPluginAvailable:()=>false}}]){
        const session=statusSession(host);
        session.update(1);
        session.restore();
        assert.equal(session.native,false);
    }
});
test('review window receives explicit icon contrast only at crossings and exit',()=>{
    const calls=[];
    const session=statusSession({style:'LIGHT',Capacitor:{getPlatform:()=>'android',isPluginAvailable:()=>false},
        icons:{async setIcons({darkIcons}){calls.push(darkIcons)}}});
    for(const p of [0,0,0,.2,.38,.5,.8,1,.36,.3,.299,0])session.update(p);
    session.restore();
    session.update(0);
    assert.deepEqual(calls,[false,true,false,true]);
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

test('installed Capacitor dispatches through the injected Android plugin header',async t=>{
    const calls=[];
    globalThis.androidBridge={};
    globalThis.Capacitor={
        PluginHeaders:[{name:'ReviewStatusBar',methods:[{name:'setIcons',rtype:'promise'}]}],
        async nativePromise(plugin,method,options){calls.push([plugin,method,options.darkIcons])}
    };
    t.after(()=>{delete globalThis.androidBridge;delete globalThis.Capacitor});
    configureNative(await import('@capacitor/core'));
    const session=statusSession();
    assert.equal(session.native,true);
    session.update(0);
    session.update(0);
    session.restore();
    await new Promise(resolve=>setImmediate(resolve));
    assert.deepEqual(calls,[['ReviewStatusBar','setIcons',false],['ReviewStatusBar','setIcons',true]]);
});
