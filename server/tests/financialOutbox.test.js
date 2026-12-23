import test from 'node:test';
import assert from 'node:assert/strict';
import {financialOutbox,lookupPath,accepted,canResumeOffline} from '../../client/src/services/financialOutbox.js';

test('offline intent needs review across IST midnight at month end',()=>{
    const now=Date.parse('2025-12-31T18:30Z');
    const item={...expense,path:'/loans',started:now-1};
    assert.equal(canResumeOffline(item,item.id,now-1),true);
    assert.equal(canResumeOffline(item,item.id,now),false);
    assert.equal(canResumeOffline(item,null,now-1),false);
    assert.equal(canResumeOffline({...item,path:'/corrections'},item.id,now-1),false);
});

const expense={path:'/committee/expenses',id:'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',body:{amount:'10.01'},started:1,fingerprint:'one'};
function fixture(){
    const f={row:null,current:true,online:true,log:[],confirmed:false};
    let tail=Promise.resolve();
    f.start=()=>financialOutbox({
        role:'Admin',current:()=>f.current,online:()=>f.online,
        read:async()=>f.row,update:async fn=>{
            const next=fn(f.row);
            if(next)f.row=next;
            return next;
        },
        lock:fn=>{const run=tail.then(fn);tail=run.catch(()=>{});return run},
        notify:r=>f.log.push(r.state),
        lookup:async path=>{f.log.push(path);return f.check?f.check():f.confirmed},
        post:async item=>{
            f.log.push('post:'+item.id);
            assert.equal(f.row.state,'processing');
            if(f.send)return f.send();
            f.confirmed=true;
            return {id:'posted'};
        }
    });
    return f;
}
test('offline first, restart only checks status, explicit retry uses the original ID',async()=>{
    const f=fixture();
    f.online=false;
    await assert.rejects(f.start().submit(expense),/Offline/);
    assert.equal(f.row.state,'pending');
    f.online=true;
    const q=f.start();
    await q.inspect(expense.id);
    assert.deepEqual(f.log,['pending','/operations/'+expense.id]);
    await q.retry(expense.id);
    assert.deepEqual(f.log.slice(-4),['/operations/'+expense.id,'processing','post:'+expense.id,'confirmed']);
    assert.equal(f.row.body,undefined);
});
test('lost response after commit reconciles on fresh client without another mutation',async()=>{
    const f=fixture();
    f.send=()=>{f.confirmed=true;throw Error('link lost')};
    await assert.rejects(f.start().submit(expense));
    await Promise.all([f.start().inspect(expense.id),f.start().retry(expense.id)]);
    assert.equal(f.row.state,'confirmed');
    assert.equal(f.log.filter(s=>s.startsWith('post:')).length,1);
});
test('client crash after marking processing retains the same request for review',async()=>{
    const f=fixture();
    f.row={...expense,state:'processing'};
    await f.start().inspect(expense.id);
    assert.equal(f.row.state,'pending');
    assert.deepEqual(f.row.body,expense.body);
    assert.equal(f.log.includes('post:'+expense.id),false);
});
for(const code of [400,401,403,409,422,500,503])test('HTTP '+code+' preserves uncertain and isolates definitive rejection',async()=>{
    const f=fixture();
    f.send=()=>{throw Object.assign(Error('refused'),{response:{status:code}})};
    if(code===403)f.check=()=>{throw Error('Access revoked')};
    await assert.rejects(f.start().submit(expense));
    assert.equal(f.row.state,[400,409,422].includes(code)?'failed':'pending');
    if(f.row.state==='pending')assert.equal(f.row.id,expense.id);
});
test('an unverified rejection never releases the slot',async()=>{
    const f=fixture();
    f.send=()=>{throw Object.assign(Error(),{response:{status:409}})};
    f.check=()=>{throw Error('lookup offline')};
    await assert.rejects(f.start().submit(expense));
    await assert.rejects(f.start().submit({...expense,id:'bbbbbbbbbbbbbbbb'}));
    assert.equal(f.row.id,expense.id);
    assert.equal(f.row.state,'pending');
});
test('stale session or committee between lookup and replay cannot send',async()=>{
    const f=fixture();
    f.row={...expense,state:'pending'};
    f.check=()=>{f.current=false;return false};
    await assert.rejects(f.start().retry(expense.id));
    assert.equal(f.log.length,1);
    assert.equal(f.row.state,'pending');
});
test('two tabs reserve one durable intent and do not re-key the confirmed operation',async()=>{
    const f=fixture();
    const results=await Promise.allSettled([expense,{...expense,id:'bbbbbbbbbbbbbbbb'}].map(x=>f.start().submit(x)));
    assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
    await assert.rejects(f.start().submit({...expense,started:Date.now()+1}));
    assert.equal(f.log.filter(s=>s.startsWith('post:')).length,1);
});
test('correction Apply is never dispatched by inspection',async()=>{
    const f=fixture();
    f.row={...expense,path:'/corrections/'+expense.id+'/apply',state:'processing'};
    await f.start().inspect(expense.id);
    assert.deepEqual(f.log,['/corrections/operations/'+expense.id,'pending']);
});
test('role routing and malformed success fail closed',async()=>{
    const vote={...expense,path:'/loans/vote'};
    assert.equal(lookupPath(vote,'Member'),'/loans/vote/operations/'+vote.id);
    assert.throws(()=>lookupPath(vote,'Admin'));
    assert.throws(()=>lookupPath(expense,'Member'));
    assert.throws(()=>lookupPath({...expense,path:'https://invalid.example'},'Admin'));
    assert.equal(accepted('/deposits','<html>'),false);
    const f=fixture();
    f.send=()=>({});
    await assert.rejects(f.start().submit(expense));
    assert.equal(f.row.state,'pending');
});
