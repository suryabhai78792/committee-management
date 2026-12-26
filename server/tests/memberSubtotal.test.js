import test from 'node:test';
import assert from 'node:assert/strict';
import {memberSubtotal} from '../controllers/ledger.js';

test('member subtotal preserves allocated paise and flags balance differences',()=>{
    const example=Object.freeze({paid:1200000n,interestShare:240000n,fineShare:60000n,expenseShare:50000n,personal:1450000n});
    assert.equal(memberSubtotal(example),1500000n);
    assert.equal(memberSubtotal({...example,personal:1449999n}),null);
    assert.equal(memberSubtotal({...example,interestShare:240001n,personal:1450001n}),1500001n);
    assert.equal(memberSubtotal({...example,expenseShare:1500001n,personal:-1n}),1500000n);
    assert.equal(memberSubtotal({paid:0n,interestShare:0n,fineShare:0n,expenseShare:0n,personal:0n}),0n);
});
