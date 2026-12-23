import test from 'node:test';
import assert from 'node:assert/strict';
import {applyProfit,captureBasis,distribute,finalAllocation} from '../controllers/profitLedger.js';
import {ProfitEntry} from '../models/financialCorrection.js';
import {cents} from '../controllers/money.js';

function fixture(){
    const rows=new Map(['A','B','C'].map((id,i)=>[id,{id,paid:[400n,300n,500n][i],
        user:{active:id!=='B',monthlyInstallment:1}}]));
    const state={rows,c:{projectedProfits:true},life:{p:4,end:12},deposits:[{member:'C',receipt:{period:4}}]};
    const event=()=>{
        const e={...captureBasis(state,{member:'A',installment:1}),interest:'0.29',fine:'0.11'};
        return {...e,shares:distribute(e)};
    };
    return {state,event,rows};
}
const ratio=e=>e.basis.map(w=>Number(w.weight)/100);
test('12:3:12 then 12:3:5, reactivation uses the remaining schedule without missed dues',()=>{
    const {rows,event}=fixture();
    const first=event(),saved=structuredClone(first);
    assert.deepEqual(ratio(first),[12,3,12]);
    rows.get('C').user.active=false;
    assert.deepEqual(ratio(event()),[12,3,5]);
    rows.get('B').user.active=true;
    rows.get('C').user.active=true;
    assert.deepEqual(ratio(event()),[12,11,12]);
    assert.equal(event().provisional,true);
    assert.deepEqual(first,saved);
});
test('before deactivation actual shares are final and a later event cannot replace them',()=>{
    const {rows,state,event}=fixture();
    rows.get('B').user.active=true;
    state.c.projectedProfits=false;
    const first=event();
    assert.equal(first.provisional,false);
    assert.deepEqual(ratio(first),[5,3,5]);
    rows.get('B').user.active=false;
    assert.equal(event().provisional,true);
    assert.deepEqual(first.shares,distribute(first));
});
test('two independent pools conserve every paisa after projected/actual mismatch',()=>{
    const {rows,event}=fixture();
    const first=event();
    rows.get('C').user.active=false;
    const second=event();
    rows.get('A').paid=700n;
    for(const e of [first,second]){
        const result=finalAllocation(e,rows);
        assert.deepEqual(result,finalAllocation(e,rows));
        for(const field of ['interest','fine']){
            assert.equal(result.shares.reduce((s,r)=>s+cents(r[field]),0n),cents(e[field]));
            assert.equal(result.shares.reduce((s,r)=>s+BigInt(r[field+'Delta'].replace('.','')),0n),0n);
        }
    }
});
test('missing contributor and zero final capital cannot create a distribution',()=>{
    const {rows,event}=fixture(),e=event();
    for(const r of rows.values())r.paid=0n;
    assert.throws(()=>finalAllocation(e,rows),/weights/);
    rows.delete('C');
    assert.throws(()=>finalAllocation(e,rows),/evidence/);
});
test('no invented historical basis or fallback for a missing event',async t=>{
    t.mock.method(ProfitEntry,'find',()=>({session(){return this},lean:async()=>[]}));
    const {state}=fixture();
    state.deposits=[{receipt:{id:'historical'},interest:0.01,fine:0}];
    await assert.rejects(applyProfit(state),/evidence/);
    state.deposits=[{receipt:{id:'current',profitVersion:1},interest:0,fine:0}];
    await assert.rejects(applyProfit(state),/evidence/);
});
