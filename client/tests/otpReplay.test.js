import {test} from 'node:test';
import assert from 'node:assert/strict';
import {financialOutbox} from '../src/services/financialOutbox.js';

test('reconnection inspects durable entries but cannot retry a write until verified',async()=>{
    let row={id:'1234567890123456',state:'processing',path:'/deposits'},posts=0,gets=0;
    const queue=financialOutbox({role:'Admin',current:()=>true,online:()=>false,canInspect:()=>true,
        read:async()=>row,update:async f=>(row=f(row)),notify:()=>{},lock:fn=>fn(),
        lookup:async()=>{gets++;return true},post:async()=>{posts++}});
    await assert.rejects(queue.retry(row.id),/Offline/);
    await queue.inspect(row.id);
    await queue.inspect(row.id);
    assert.deepEqual([row.state,gets,posts],['confirmed',1,0]);
});
