import test from 'node:test';
import assert from 'node:assert/strict';
import {financeBatch,replayFinance} from '../src/services/financeReplay.js';
import {QueryClient} from '@tanstack/react-query';

const snapshot=(financeHead,...financeEvents)=>({financeHead,financeEvents,dashboard:{},summary:{}});
const first={revision:1,resource:'deposits'},second={revision:2,resource:'loans'};
const base=snapshot(0),next=snapshot(2,second,first,second);
test('reorder, collapse duplicates and refuse rollback or conflicting history',()=>{
    assert.deepEqual(financeBatch(base,next),['deposits','loans']);
    assert.deepEqual(financeBatch(next,next),[]);
    assert.throws(()=>financeBatch(next,base),/rollback/);
    assert.throws(()=>financeBatch(base,snapshot(1,first,{...first,resource:'loans'})),/Conflicting/);
    assert.equal(financeBatch(base,snapshot(2,second)),null);
    assert.equal(financeBatch(base,snapshot(90)),null);
});
test('validate initial and overlapping events before accepting a checkpoint',()=>{
    assert.throws(()=>financeBatch(undefined,snapshot(1,{revision:2,resource:'deposits'})));
    assert.throws(()=>financeBatch(snapshot(1,first),snapshot(2,{...first,resource:'loans'},second)));
    assert.throws(()=>financeBatch(base,snapshot(1,{revision:0,resource:'deposits'})));
    assert.deepEqual(financeBatch(base,snapshot(1,{revision:1,resource:'correctionPosted'})),['correctionPosted']);
});
test('paused active pages block checkpoint advancement',async()=>{
    const client={invalidateQueries:async()=>{},getQueryCache:()=>({findAll:()=>[{state:{fetchStatus:'paused'}}]})};
    await assert.rejects(replayFinance(client,[],base,next,()=>true),/Incomplete/);
});
test('replay affects only related scoped queries, including deletions after restart',async()=>{
    const client=new QueryClient();
    const scope=['page','member','Member','session','committee',1];
    const keys=[scope,...[1,2,3,4,5].map(i=>scope.map((v,j)=>i===j?'other':v))]
        .map(s=>[...s,'/deposits',{}]);
    keys.push([...scope,'/summary',{}],[...scope,'/auth/roles',{}]);
    for(const k of keys)client.setQueryData(k,{});
    await replayFinance(client,scope,structuredClone(base),next,()=>true);
    assert.deepEqual(keys.map(k=>client.getQueryState(k).isInvalidated),keys.map((_,i)=>i===0));
    client.clear();
});
test('interruption and revocation stop checkpoint advancement',async()=>{
    let durable=base;
    async function attempt(client,current){
        await replayFinance(client,[],durable,next,current);
        durable=next;
    }
    await assert.rejects(attempt({invalidateQueries:()=>Promise.reject(Error('interrupted'))},()=>true));
    assert.equal(durable,base);
    let live=true;
    await assert.rejects(attempt({invalidateQueries:()=>{live=false}},()=>live));
    assert.equal(durable,base);
});
