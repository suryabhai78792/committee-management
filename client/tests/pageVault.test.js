import test from 'node:test';
import assert from 'node:assert/strict';
import {credentials} from '../src/universal-auth/vault.js';
import {pageSlot,purgePages,eligible} from '../src/services/pageVault.js';

// Minimal deterministic IDB adapter to inject quota errors. The browser suite
// checks the real object store independently.
const rows=new Map();
let quota=false;
globalThis.location={origin:'https://fixture.invalid'};
globalThis.indexedDB={open(){
    const request={result:{transaction(){
        const tx={objectStore:()=>({
            get:key=>{
                const op={result:rows.get(key)};
                queueMicrotask(()=>{
                    try{op.onsuccess?.()}catch(e){tx.error=e;tx.onabort?.()}
                    tx.oncomplete?.();
                });
                return op;
            },
            clear:()=>rows.clear(),
            put:(value,key)=>{if(quota)throw Error('Quota');rows.set(key,value)},
            index:()=>({openKeyCursor:()=>({})})
        })};
        // A synchronous quota exception can occur before a listener is attached.
        queueMicrotask(()=>queueMicrotask(()=>tx.oncomplete?.()));
        return tx;
    }}};
    queueMicrotask(()=>request.onsuccess());
    return request;
}};
const auth={storageKey:btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))};
const scope=['page','member','Member','session','committee',1];
const slot=(s=scope,account='account',env='review',guard=()=>true)=>pageSlot(s,'/summary',{},account,env,guard);
const value={data:{total:100},cursor:'first'};
test('restart requires reauthorization and exactly matching identity',async()=>{
    credentials(auth);
    await (await slot()).commit(value);
    const record=[...rows.values()][0];
    assert.equal(record.data,undefined);
    assert.ok(record.ciphertext instanceof ArrayBuffer);
    credentials(null);
    assert.equal((await slot()).snapshot,null);
    credentials(auth);
    assert.deepEqual((await slot()).snapshot.data,value.data);
    for(const index of [1,2,3,4]){
        const changed=[...scope];
        changed[index]='other';
        assert.equal((await slot(changed)).snapshot,undefined);
    }
    assert.equal((await slot(scope,'other')).snapshot,undefined);
    assert.equal((await slot(scope,'account','production')).snapshot,undefined);
    assert.equal(eligible('/auth/sessions'),false);
    assert.equal(eligible('/messages'),false);
});
test('late response cannot roll back another tab or resurrect a purged snapshot',async()=>{
    credentials(auth);
    const first=await slot(),second=await slot();
    await second.commit({data:{total:200},cursor:'second'});
    await first.commit(value);
    assert.equal((await slot()).snapshot.cursor,'second');
    const late=await slot();
    purgePages();
    await new Promise(resolve=>setImmediate(resolve));
    await late.commit(value);
    assert.equal((await slot()).snapshot,undefined);
    await (await slot()).commit(value);
});
test('old guards cannot replace a valid row, corruption and quota fail safely',async()=>{
    credentials(auth);
    let live=true;
    const old=await slot(scope,'account','review',()=>live);
    live=false;
    await old.commit({...value,cursor:'stale'});
    assert.equal((await slot()).snapshot.cursor,value.cursor);
    const record=[...rows.values()][0];
    new Uint8Array(record.ciphertext)[0]^=1;
    assert.equal((await slot()).snapshot,undefined);
    quota=true;
    await assert.rejects((await slot()).commit(value),/Quota/);
    quota=false;
    purgePages();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(rows.size,0);
});
