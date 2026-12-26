import test from 'node:test';
import assert from 'node:assert/strict';
import {testingQuota} from './testingQuota.js';
const owner='a'.repeat(24),replica='test'+'b'.repeat(32);
const connection={host:'127.0.0.1',readyState:1,name:'fixture',getClient:()=>({options:{replicaSet:replica}})};
const config={enabled:true,admins:[owner],connection,replica};
const read=async(c,opts={})=>testingQuota(c).resolve({resource:'committee',owner,...opts});
test('temporary limits require explicit authority and isolated replica',async()=>{
    assert.equal(await read(),0);
    for(const bad of [{enabled:false},{enabled:'true'},{admins:[]},{admins:['invalid']},{replica:'review'},
        {connection:{...connection,host:'example.invalid'}},{connection:{...connection,name:'production'}},
        {connection:{...connection,readyState:0}}])assert.equal(await read({...config,...bad}),0);
    assert.equal(await read(config,{owner:'b'.repeat(24),role:'Admin',quota:5}),0);
    assert.equal(await read(config),5);
});
test('production cannot opt in with a test allowlist',async()=>{
    const prior=process.env.NODE_ENV;
    try{process.env.NODE_ENV='production';assert.equal(await read(config),0)}
    finally{if(prior===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=prior}
});
test('aggregate includes inactive and excess historical membership rows',async()=>{
    let used=60;
    const db={...connection,model:()=>({find:()=>({distinct:()=>({session:()=>['local','other']})}),
        countDocuments:filter=>({session:()=>{assert.ok(!('active' in filter));return used}})})};
    const current=()=>read({...config,connection:db},{resource:'member',committee:'local'});
    assert.equal(await current(),15);
    used=73;assert.equal(await current(),2);
    used=80;assert.equal(await current(),0);
    assert.equal(await read({...config,connection:db},{resource:'member',committee:'foreign'}),0);
});
