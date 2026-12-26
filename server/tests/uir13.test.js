import test from 'node:test';
import assert from 'node:assert/strict';
import {register} from '../controllers/finance.js';

test('register uses original and corrected receipt allocations exactly once',()=>{
    const receipt=Object.freeze({repayment:'20.25',total:'130.25'});
    const deposit=Object.freeze({monthly:100,interest:8,fine:2,loan:0,received:0,back:0,receipt});
    const adjustedReceipt={installment:'100.00',charge:'6.00',previous:'2.00',fine:'2.00',
        repayment:'30.75',total:'140.75'};
    const {entries,totals}=register([deposit,{...deposit,adjustedReceipt},
        {monthly:10,loan:1,interest:2,received:15,back:2}]);
    assert.deepEqual(entries.map(r=>[r.loan,r.received,r.total]),[
        ['20.25','130.25','130.25'],['30.75','140.75','140.75'],['1.00','15.00','13.00']]);
    assert.equal(totals.total,'284.00');
    assert.equal(totals.received,'286.00');
    assert.equal(totals.back,'2.00');
    assert.equal(totals.loan,'52.00');
});
