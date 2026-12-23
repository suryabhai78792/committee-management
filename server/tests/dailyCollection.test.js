import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyCollection} from '../controllers/dailyCollection.js';

function deposit(id,utc,monthly){
    const paidAt=new Date(utc);
    return {committee:'a',member:id,paidAt,monthly,interest:0.02,fine:0.01,paymentStatus:'Paid',
        receipt:{id,member:id,committee:'a',paidAt:paidAt.toISOString(),repayment:0,
            minimum:monthly+0.03,total:monthly+0.03}};
}
const start='2026-12-31T18:30:00Z';
const records=()=>({committee:{_id:'a'},deposits:[
    deposit('new',start,10),deposit('old','2026-12-31T18:29:59.999Z',500)
],interest:[],transactions:[],loans:[]});
test('IST new year excludes prior month to the millisecond',()=>{
    const r=records();
    r.loans.push({committee:'a',issuedAt:new Date(start),approvalId:'L',principal:20});
    assert.deepEqual(dailyCollection(r,new Date(start)),{date:'2027-01-01',before:'0.00',
        earlier:'0.00',latest:'10.03',today:'10.03',issued:'20.00',available:'-9.97'});
});
test('midnight resets latest and today, preserves earlier monthly cash',()=>{
    const r=records(),now=new Date('2027-01-01T18:30:00Z');
    const empty=dailyCollection(r,now);
    assert.equal(empty.today,'0.00');
    assert.equal(empty.before,'10.03');
    r.deposits.unshift(deposit('y',now,20),deposit('x',now,30));
    assert.equal(dailyCollection(r,now).today,undefined);
    r.deposits[0]=deposit('y',+now+1,20);
    const result=dailyCollection(r,new Date(+now+1));
    assert.equal(result.latest,'20.03');
    assert.equal(result.earlier,'30.03');
    assert.equal(result.available,'60.09');
});
test('reject foreign, missing, duplicated and inconsistent records',()=>{
    for(const change of [d=>d.committee='b',d=>d.receipt=null,d=>d.receipt.total=2,
        d=>d.paymentStatus='Partial',d=>d.paidAt=null,d=>d.receipt.repayment=1]){
        const r=records();
        change(r.deposits[0]);
        assert.equal(dailyCollection(r,new Date(start)).today,undefined);
    }
    const r=records();
    r.deposits.push(r.deposits[0]);
    assert.equal(dailyCollection(r,new Date(start)).today,undefined);
});
