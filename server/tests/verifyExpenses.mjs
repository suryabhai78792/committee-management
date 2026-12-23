import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {Expense,Transaction,User} from '../models/index.js';
import {cents} from '../controllers/money.js';

export async function verifyExpenses({api,a,b,c,group},extra,p){
    const path='committee/expenses';
    const date=new Date(Date.now()+19800000).toISOString().slice(0,10);
    const input={date,category:'Office',purpose:'Stationery',amount:'10.01',operationId:randomUUID()};
    const summary=async()=> (await api(b,'summary')).dashboard;
    const before=await summary();
    const daily=async()=> (await api(a,'summary')).dashboard.daily;
    const initial=await daily();
    await api(b,path,input,403);
    await api({...c,scope:group.id},path,undefined,403);
    for(const amount of ['0','0.001','99999999','-1'])await api(a,path,{...input,amount},400);
    await api(a,path+'?from=2026-02-30',undefined,400);
    const original=Transaction.create;
    try{
        Transaction.create=async()=>{throw Error('Synthetic failure')};
        await api(a,path,input,500);
    }finally{Transaction.create=original}
    assert.equal(await Expense.countDocuments(),0);
    const post=()=>api(a,path,input,201);
    const results=await Promise.all([post(),post()]);
    assert.equal(results[0].id,results[1].id);
    await api(a,path,{...input,amount:'1'},409);
    assert.equal(await Transaction.countDocuments({type:'expense'}),1);
    await assert.rejects(Expense.updateOne({_id:results[0].id},{$set:{shares:[]}}),/immutable/);
    const list=(await api(a,path+'?from='+date+'&to='+date)).items;
    assert.equal(list.length,1);
    assert.equal(list[0].shares.reduce((n,s)=>n+cents(s.amount),0n),1001n);
    assert.equal((await api(a,path+'?to=2000-01-01')).items.length,0);
    const [member]=(await api(b,path)).items;
    assert.equal(member.shares,undefined);
    const after=await summary();
    assert.equal(cents(initial.available)-cents((await daily()).available),1001n);
    assert.equal(initial.today,(await daily()).today);
    for(const k of ['balance','capital'])assert.equal(cents(before.committee[k])-cents(after.committee[k]),1001n);
    for(const k of ['outstanding','issued','returned'])assert.equal(before.committee[k],after.committee[k]);
    assert.equal(cents(before.member.personal)-cents(after.member.personal),cents(member.share));
    const report=(await api(a,'summary?year='+Math.floor(p/12)+'&month='+(p%12+1))).dashboard.report;
    assert.equal(report.annual[p%12].expense,'10.01');
    await User.updateOne({_id:extra[3].id},{active:false});
    assert.deepEqual((await api(a,path)).items,list);
    assert.equal((await summary()).member.expenseShare,member.share);
    console.log('PASS expense isolation, rollback, replay, range, shares, capital, cash, loans and snapshot');
}
