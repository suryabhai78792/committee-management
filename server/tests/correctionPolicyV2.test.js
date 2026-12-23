import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate} from '../controllers/corrections.js';
import {revise,redistribute} from '../controllers/correctionProjection.js';
import {cents} from '../controllers/money.js';
const end=new Date('2026-12-31T18:29:59.999Z');
const request={period:2026*12+11,approvals:['a','b','b'],rejections:['d']};
test('IST month expiry supersedes approval at midnight',()=>{
    assert.equal(evaluate(request,['a'],end).state,'APPROVED');
    assert.equal(evaluate(request,['a'],new Date(+end+1)).state,'EXPIRED');
});
test('dynamic votes use distinct current members, including reactivated voters',()=>{
    const check=(list,count,required,state)=>{
        const v=evaluate(request,list,end);
        assert.deepEqual([v.count,v.required,v.state],[count,required,state]);
    };
    check([],0,0,'PENDING');
    check(['a','b','c','d'],2,2,'APPROVED');
    check(['a','c','d'],1,2,'PENDING');
    check(['a','b','c','d','e'],2,3,'PENDING');
    check(['b','b','a'],2,1,'APPROVED');
    check(['d'],0,1,'PENDING');
});
const receipt=Object.freeze({installment:'10.00',charge:'1.01',previous:'2.00',fine:'0.02',
    repayment:'2.00',principal:'4.00',loanId:'loan',minimum:'13.03',total:'15.03'});
for(const [category,key] of Object.entries({INSTALLMENT:'installment',INTEREST:'charge',FINE:'fine',PRINCIPAL_REPAYMENT:'repayment'})){
    test(category+' corrects only one component and keeps arrears',()=>{
        const view=revise(receipt,category,'3.03');
        assert.equal(view[key],'3.03');
        assert.equal(view.previous,'2.00');
        assert.equal(cents(view.total),cents(receipt.total)+303n-cents(receipt[key]));
        assert.equal(cents(view.remaining)+cents(view.repayment),400n);
        assert.throws(()=>revise(receipt,category,'0.001'));
        assert.throws(()=>revise(receipt,category,'-1'));
        assert.throws(()=>revise(receipt,category,receipt[key]));
    });
}
test('principal and expense bounds, frozen allocation has no incremental rounding drift',()=>{
    assert.throws(()=>revise(receipt,'PRINCIPAL_REPAYMENT','4.01'));
    assert.throws(()=>revise(receipt,'EXPENSE','2'));
    const roster=['a','c','b'].map(member=>({member}));
    const first=redistribute(roster,'10.01');
    assert.deepEqual(redistribute(redistribute(first,'9.99'),'10.01'),first);
    assert.deepEqual(first.map(s=>s.amount),['3.34','3.34','3.33']);
    assert.throws(()=>redistribute(roster,'0'));
});
