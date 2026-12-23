import test from 'node:test';
import assert from 'node:assert/strict';
import {balances,equalShares,settlement} from '../controllers/accounting.js';
import {cents} from '../controllers/money.js';

test('expense allocation conserves paise independently of database order',()=>{
    for(const n of [1n,2n,3n,1001n,99999999999999n]){
        const shares=equalShares(n,['c','b','a']);
        assert.deepEqual(shares,equalShares(n,['b','a','c']));
        const values=shares.map(s=>cents(s.amount));
        assert.equal(values.reduce((a,b)=>a+b),n);
        assert.ok(values[0]-values[2]<=1n);
    }
    assert.throws(()=>equalShares(10n,[]));
    assert.throws(()=>equalShares(10n,['a','a']));
});

test('frozen expense includes zero contributor and excludes later joiner',()=>{
    const people=['a','b','c'].map(_id=>({_id,active:true}));
    const expense={amount:'1.01',shares:equalShares(101n,['b','a'])};
    const deposits=[{member:'b',monthly:10,interest:0,fine:0,receipt:{}}];
    const read=()=>balances(people,deposits,[],[expense]);
    const {rows,cash}=read();
    assert.equal(cash,899n);
    assert.deepEqual([...rows.values()].map(r=>r.personal),[-51n,950n,0n]);
    assert.equal(settlement(-51n,0n).payout,'0.00');
    expense.shares[0].amount='0.50';
    assert.throws(read,/snapshot/);
});
