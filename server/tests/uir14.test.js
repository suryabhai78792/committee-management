import test from 'node:test';
import assert from 'node:assert/strict';
import {dailyCollection} from '../controllers/dailyCollection.js';
import {globalId,mobileKey,reconcile} from '../universal-auth/identity.js';
import {asRole} from '../universal-auth/roles.js';

test('UIR14 active-only counts retain posted inactive money and subtract issuance once',()=>{
    const now=new Date('2026-12-28T06:00Z');
    const records={committee:{_id:'c'},people:[{_id:'a',active:true},{_id:'b',active:false},{_id:'d',active:true}],
        interest:[],expenses:[{committee:'c',date:'2026-12-28',amount:20}],
        transactions:[{type:'repayment',committee:'c',effectiveAt:now,member:'a',resourceId:'x',amount:1000}],
        loans:[{committee:'c',issuedAt:now,approvalId:'loan',principal:3000}],
        deposits:['a','b'].map((member,i)=>({member,committee:'c',paidAt:now,paymentStatus:'Paid',
            monthly:2000,interest:500,fine:75,receipt:{id:member,committee:'c',member,paidAt:now.toISOString(),
                loanId:'x',repayment:i?0:1000,minimum:2575,total:i?2575:3575}}))};
    const result=dailyCollection(records,now,true);
    assert.equal(result.members,'1/2');
    assert.deepEqual(result.amounts,['4000.00','1000.00','1000.00','150.00','6150.00','3000.00','3150.00']);
    records.transactions=[];
    assert.equal(dailyCollection(records,now,true).amounts,undefined);
});
test('UIR14 dry-run highlights collisions without merging phone matches',()=>{
    assert.equal(globalId(' Name@SPIRITI.COM '),'name@spiriti.com');
    assert.equal(globalId('a@spiriti.com@spiriti.com'),undefined);
    assert.equal(mobileKey('+91 11111-11111'),'911111111111');
    const rows=[{_id:1,username:'a',mobile:'1234567890'},{_id:2,username:'A',mobile:'1234567890'},
        {_id:3,username:'old@example.invalid'},{_id:4,accountRef:1}];
    const original=structuredClone(rows);
    assert.deepEqual(reconcile(rows),{eligible:0,missing:1,conflicts:1,sharedNumbers:1});
    assert.deepEqual(rows,original);
});
test('UIR14 Admin ownership does not imply Member status or reverse access',async()=>{
    const admin={_id:1,role:'Admin',active:true,toObject:()=>({_id:1,role:'Admin'})};
    assert.equal(await asRole({...admin,active:false,sharedLogin:true},'Admin',{}),null);
    assert.equal(await asRole(admin,'Member',{exists:async()=>false}),null);
    const member=await asRole(admin,'Member',{exists:async q=>q.active&&q.role==='Member'&&q.accountRef===1});
    assert.equal(member.role,'Member');
    assert.equal(member.committee,null);
    assert.equal(await asRole(member,'Admin',{}),null);
    assert.equal(admin.role,'Admin');
});
