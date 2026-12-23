import test from 'node:test';
import assert from 'node:assert/strict';
import {electorateOf} from '../controllers/corrections.js';
import {split} from '../controllers/accounting.js';
import {openPeriod} from '../controllers/correctionLedger.js';
test('IST cutoff, locked receipt and period reconciliation prevent automatic posting',()=>{
    const d={paidAt:new Date('2026-12-12T00:00Z'),receipt:{period:2026*12+11}};
    const now=new Date('2026-12-31T18:29:59Z');
    assert.equal(openPeriod({},d,now),true);
    assert.equal(openPeriod({},d,new Date('2026-12-31T18:30:00Z')),false);
    assert.equal(openPeriod({closedPeriods:['2026-12']},d,now),false);
    assert.equal(openPeriod({reconciledPeriods:[d.receipt.period]},d,now),false);
    assert.equal(openPeriod({},{...d,reconciledAt:now},now),false);
    assert.equal(openPeriod({},{...d,receipt:{...d.receipt,closed:true}},now),false);
});
for(const [size,required] of [[3,2],[4,2],[5,3],[6,3],[7,4],[10,5]]){
    test('correction electorate '+size+' requires '+required,()=>{
        const ids=Array.from({length:size},(_,i)=>String(i));
        const result=electorateOf([...ids,ids[0]]);
        assert.deepEqual(result.electorate,ids);
        assert.equal(result.required,required);
    });
}
test('correction allocation is exact to paise and keeps the minimum fixed',()=>{
    const receipt={minimum:'100.01',principal:'9.99'};
    assert.deepEqual(split(receipt,'100.03'),{repayment:'0.02',remaining:'9.97'});
    assert.throws(()=>split(receipt,'110.01'));
    assert.throws(()=>split(receipt,'100.001'));
});
