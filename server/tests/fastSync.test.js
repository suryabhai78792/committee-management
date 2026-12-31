import test from 'node:test';
import assert from 'node:assert/strict';
import {projection,delta} from '../middleware/pageSync.js';
import {applyPage} from '../../client/src/services/pageVault.js';

const scope='synthetic';
const original={rows:[{id:1},{id:2},{id:3}],total:3,obsolete:true};
const previous=projection(scope,original);
const saved={data:original,cursor:previous.cursor};
const packet=(data,base=saved.cursor,manifest=previous)=>({
    scope,pageSync:1,...delta(data,projection(scope,data),manifest,base)
});
test('unchanged snapshots carry no records',async()=>{
    const response=packet(original);
    assert.equal(response.kind,'same');
    assert.equal(response.data,undefined);
    assert.deepEqual(await applyPage(response,saved),saved);
});
test('missed, reordered, deleted, repeated and edited rows reconcile in authoritative order',async()=>{
    const data={rows:[{id:3},{id:2,updated:true},{id:3}],total:3};
    const response=packet(data);
    assert.deepEqual(response.fields[0].rows,[2,{value:data.rows[1]},2]);
    const applied=await applyPage(response,saved);
    assert.deepEqual(applied.data,data);
    await assert.rejects(applyPage(response,applied));
    assert.deepEqual((await applyPage(response,saved)).data,data);
});
test('interrupted or corrupt delta never advances cursor',async()=>{
    const response=packet({rows:[{id:1}],total:1});
    response.fields.pop();
    await assert.rejects(applyPage(response,saved));
    assert.equal(saved.data.rows.length,3);
});
test('missing manifest or invalid cursor gives full recovery',async()=>{
    for(const response of [packet(original,'unknown'),packet({rows:[]},saved.cursor,null)]){
        assert.equal(response.kind,'full');
        assert.deepEqual((await applyPage(response,null)).data,response.data);
    }
    assert.notEqual(projection('other',original).cursor,saved.cursor);
});
test('reconcile multiple committed changes, deletion, duplicates and interrupted delivery after restart',async()=>{
    let durable=structuredClone(saved);
    const update={rows:[{id:2},{id:4}],total:99};
    const newer={rows:[{id:4}],total:75};
    const delayed=packet(update);
    const latest=packet(newer);
    const damaged=structuredClone(latest);
    damaged.fields.find(f=>f.name==='total').value=100;
    await assert.rejects(applyPage(damaged,durable));
    assert.equal(durable.cursor,saved.cursor);
    durable=structuredClone(await applyPage(latest,durable));
    for(const old of [delayed,latest])await assert.rejects(applyPage(old,durable));
    const current=await applyPage(packet(newer,durable.cursor,null),durable);
    assert.deepEqual(current.data,newer);
    assert.deepEqual((await applyPage(packet(newer,'expired',null),null)).data,newer);
});
