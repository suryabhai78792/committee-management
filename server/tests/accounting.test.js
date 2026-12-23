import {test} from 'node:test';
import assert from 'node:assert/strict';
import {allocate,balances,day,eligibility,interest,lifecycle,period,policy,quote,settlement,split} from '../controllers/accounting.js';
import {voting} from '../controllers/ledger.js';
const date=new Date('2026-12-05T10:00Z'),p=period(date);
const c={duration:3,startedAt:new Date('2026-01-01'),policies:[{from:p-12,rate:2,daily:10},{from:p+1,rate:3,daily:15}],dueDay:5,openingCash:0,liabilities:0};
const r={user:{name:'Fixture',monthlyInstallment:1000,active:true},principal:1000000n,id:'1'};
for(const [missed,late,loan,total] of [[0,0,true,1200],[1,0,true,1400],[2,0,true,1600],[3,0,true,1800],[1,3,true,1430],[2,3,true,1630],[1,0,false,1000]]){
    test('A01 minimum '+total,()=>{
        const items=loan?Array.from({length:missed+1},(_,i)=>({period:p-i,amount:'200.00',basis:'10000.00',rate:2})):[];
        const q=quote(c,{...r,principal:loan?r.principal:0n},new Date(+date+late*86400000),items);
        assert.equal(q.minimum,total+'.00');
        assert.equal(q.arrears.length,loan?missed:0);
        assert.throws(()=>split(q,total-0.01));
        assert.throws(()=>split(q,total+10001));
        if(loan)assert.equal(split(q,total+250).remaining,'9750.00');
    });
}
test('IST, rate history, rounding and issue month',()=>{
    assert.equal(day(new Date('2026-12-31T18:30Z')),1);
    assert.equal(policy(c,p).rate,2);
    assert.equal(policy(c,p+1).daily,15);
    assert.equal(interest(25n,2),1n);
    assert.equal(quote(c,r,date,[]).charge,'0.00');
});
test('largest remainder, ties and count',()=>{
    const w=['c','a','b'].map(id=>({id,paid:1n}));
    assert.deepEqual([...allocate(2n,w)],[['a',1n],['b',1n],['c',0n]]);
    assert.throws(()=>allocate(1n,[]));
    const {rows}=balances([{_id:'a',active:true},{_id:'b',active:true}],
        ['a','b','b'].map(member=>({member,monthly:1000,receipt:{},fine:1,interest:2})),[]);
    assert.equal(rows.get('b').count,2);
    assert.equal(rows.get('b').personal,200600n);
});
test('duration limits, outstanding, cooling and shortfall',()=>{
    const free={...r,principal:0n};
    for(let i=1;i<=3;i++){
        const life=lifecycle(c,new Date(Date.UTC(2025+i,1,1)));
        assert.equal(eligibility(free,life,99999999n,false).eligible,10000*i+'.00');
        assert.equal(eligibility(free,life,100n,false).eligible,'1.00');
        for(const [who,cooling] of [[r,false],[free,true]])assert.equal(eligibility(who,life,100n,cooling).eligible,'0.00');
    }
    assert(lifecycle(c,new Date('2029-01-02')).mature);
    assert.equal(settlement(300n,500n).status,'pending');
    assert.equal(settlement(300n,500n).shortfall,'2.00');
});
test('zero voters, voter uniqueness and changed electorate',()=>{
    const state={c:{electorateVersion:1},rows:new Map([['1',r]])};
    const req={electorate:[],version:1,votes:[]};
    assert(!voting(state,r,req).approved);
    for(const id of ['2','3','4','5'])state.rows.set(id,{...r,id});
    req.electorate=['2','3','4','5'];req.votes=['2','2'];
    assert(!voting(state,r,req).approved);
    req.votes.push('3');
    assert(voting(state,r,req).approved);
    state.c.electorateVersion++;
    assert(!voting(state,r,req).valid);
});
