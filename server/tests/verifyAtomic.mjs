import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {Committee,Deposit,Expense,FinancialOperation,Transaction,User} from '../models/index.js';
import {ProfitEntry} from '../models/financialCorrection.js';
import {period,day} from '../controllers/accounting.js';
import {cents,decimal} from '../controllers/money.js';

async function restartAttempt(input,interrupt){
    const child=fork(new URL('./atomicWorker.mjs',import.meta.url),[],{
        windowsHide:true,timeout:30000,stdio:['ignore','ignore','inherit','ipc']
    });
    const result=once(child,'exit');
    const replies=[];
    child.on('message',m=>replies.push(m));
    child.send({...input,interrupt});
    const [code]=await result;
    assert.equal(code,interrupt?73:0);
    assert.equal(replies.length,interrupt?0:1);
    return replies[0];
}

export async function verifyAtomic({a,b,c,group,member,api,uri,rs,password}){
    const committee=group.id,now=new Date(),p=period(now);
    await Committee.updateOne({_id:committee},{$set:{duration:1,startedAt:new Date(+now-86400000),
        dueDay:Math.max(5,Math.min(28,day(now)-1)),openingCash:0,liabilities:0,financeRevision:0,
        electorateVersion:0,policies:[{from:p-1,rate:2,daily:1}]}});
    await User.updateOne({_id:member.id},{$set:{monthlyInstallment:100.01}});
    const {bill}=await api(a,'loans/overview?member='+member.id);
    const body={operationId:randomUUID(),member:member.id,period:p,day:bill.day,principal:bill.principal,
        minimum:bill.minimum,actual:bill.minimum};
    const models=[Deposit,Transaction,ProfitEntry,FinancialOperation];
    const count=()=>Promise.all(models.map(m=>m.countDocuments()));
    const create=FinancialOperation.create;
    try{
        FinancialOperation.create=async function(...args){
            await create.apply(this,args);
            throw Error('Synthetic interruption after operation receipt, before commit');
        };
        await api(a,'deposits',body,500);
    }finally{FinancialOperation.create=create}
    assert.deepEqual(await count(),[0,0,0,0]);
    assert.equal((await Committee.findById(committee)).financeRevision,0);
    const events=async()=> (await Committee.findById(committee).select('+financeEvents').lean()).financeEvents||[];
    assert.deepEqual(await events(),[]);
    const lookup='operations/'+body.operationId;
    await api(a,lookup,undefined,404);
    console.log('PASS precommit interruption rolls back receipt, audit, event, operation and committee lock');

    const input={uri,rs,password,committee,body};
    await restartAttempt(input,true);
    assert.deepEqual(await count(),[1,1,1,1]);
    const original=await Deposit.findOne({committee}).lean();
    const id=await restartAttempt(input,false);
    assert.equal(id,original.receipt.id);
    assert.equal((await api(a,lookup)).confirmed,true);
    await api(b,lookup,undefined,403);
    await api(c,lookup,undefined,404);
    await api(a,'deposits',{...body,actual:'1.01'},409);
    const replays=await Promise.all(Array.from({length:4},()=>api(a,'deposits',body)));
    assert.ok(replays.every(r=>r.receipt.id===id));
    await api(a,'deposits',{...body,operationId:randomUUID()},409);
    assert.deepEqual(await count(),[1,1,1,1]);
    console.log('PASS lost response after majority commit, fresh process replay, scoped lookup, payload conflict and duplicate month');

    const expense={date:new Date(+now+19800000).toISOString().slice(0,10),purpose:'Concurrent fixture',
        category:'Test',amount:'75.01',operationId:randomUUID()};
    const path='committee/expenses';
    const rival={...expense,operationId:randomUUID()};
    const race=await Promise.allSettled([expense,rival].map(v=>api(a,path,v,201)));
    const winners=race.filter(r=>r.status==='fulfilled');
    assert.equal(winners.length,1);
    assert.match(race.find(r=>r.status==='rejected').reason.message,/HTTP 400/);
    const winner=race[0].status==='fulfilled'?expense:rival;
    const loser=winner===expense?rival:expense;
    assert.equal((await api(a,path,winner,201)).id,winners[0].value.id);
    await api(a,'operations/'+loser.operationId,undefined,404);
    const small={...expense,operationId:randomUUID(),amount:'0.01'};
    const simultaneous=await Promise.all([api(a,path,small,201),api(a,path,small,201)]);
    assert.equal(simultaneous[0].id,simultaneous[1].id);
    assert.deepEqual(await count(),[1,3,1,3]);
    assert.deepEqual(await events(),[
        {revision:1,resource:'deposits'},
        {revision:2,resource:'committee'},
        {revision:3,resource:'committee'}
    ]);
    console.log('PASS transactional event order after interruption, restart and competing retries');
    assert.equal(await Expense.countDocuments({committee}),2);
    const {dashboard}=await api(a,'summary');
    assert.equal(dashboard.committee.balance,decimal(cents(body.actual)-7502n));
    assert.equal(dashboard.committee.balance,(await api(b,'summary')).dashboard.member.personal);
    assert.deepEqual(await Deposit.findOne({committee}).lean(),original);
    console.log('PASS competing spends serialized, same-key race exactly once, immutable history, member and cash reconcile');
}
