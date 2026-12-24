import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {Committee,Deposit,Expense,Settlement,Transaction,User} from '../models/index.js';
import {day} from '../controllers/accounting.js';
import {browser} from './m29Devices.mjs';
import {ProfitEntry} from '../models/financialCorrection.js';
import {verifyMemberDisplay} from './memberDisplay.mjs';

// Only called by CFD13 in the disposable replica runner.
export async function verifyProfit(ctx,{extra,v1,v2,p,fixtureLoan,go}){
    const {a,b,member,group,api}=ctx;
    const [inactive,borrower]=extra;
    const committee=group.id,now=new Date(),today=day(now);
    const dueDay=Math.max(5,Math.min(today-1,28));
    const late=Math.max(0,today-dueDay);
    const daily=297;
    const fine=late*daily;
    const amount=n=>n.toFixed(2);
    const date=new Date(+now+19800000).toISOString().slice(0,10);
    const stamp=(month,d)=>new Date(Date.UTC(Math.floor(month/12),month%12,d));
    await Committee.updateOne({_id:committee},{$set:{duration:1,startedAt:stamp(p-3,1),dueDay,policies:[{from:p-12,rate:11,daily}]}});
    await User.updateMany({committee},{$set:{monthlyInstallment:0}});
    const paid=1000;
    for(const person of [member,inactive,borrower]){
        await User.updateOne({_id:person.id},{$set:{monthlyInstallment:paid}});
        for(let month=p-3;month<p;month++){
        const paidAt=stamp(month,2),base={committee,member:person.id};
        const receipt={...base,id:randomUUID(),period:month,paidAt:paidAt.toISOString(),installment:amount(paid),
            charge:'0.00',previous:'0.00',fine:'0.00',minimum:amount(paid),total:amount(paid),
            principal:'0.00',repayment:'0.00',remaining:'0.00',loanId:null};
        const d=await Deposit.create({...base,year:Math.floor(month/12),month:month%12+1,monthly:paid,
            paidAt,paymentStatus:'Paid',interest:0,fine:0,assessedTotal:paid,receipt});
        await Transaction.create({...base,type:'deposit',amount:paid,resourceId:d._id,effectiveAt:paidAt});
        }
    }
    await fixtureLoan({committee,member:borrower.id,principal:5400,issuedAt:stamp(p-1,3),approvalId:borrower._id});
    const overview=who=>api(a,'loans/overview?member='+who.id);
    const status=active=>api(a,'members/'+inactive.id,{active},200,'PUT');
    const first=(await overview(member)).bill;
    await api(a,'deposits',{operationId:randomUUID(),member:member.id,period:p,day:today,minimum:first.minimum,
        actual:first.minimum,principal:first.principal});
    const initial=await ProfitEntry.findOne({committee}).lean();
    assert.equal(initial.provisional,false);
    await status(false);
    await api(v1,'summary',undefined,401);
    assert.equal((await overview(inactive)).personal.personal,amount(3000+fine*0.3));
    const {bill}=await overview(borrower);
    assert.equal(bill.minimum,amount(1594+fine));
    const body={operationId:randomUUID(),member:borrower.id,period:p,day:today,minimum:bill.minimum,
        actual:bill.minimum,principal:bill.principal};
    const posted=await api(a,'deposits',body);
    assert.deepEqual((await api(a,'deposits',body)).receipt,posted.receipt);
    const history=await Deposit.find({committee}).sort({_id:1}).lean();
    assert.equal(history.length,11);
    const projection=await ProfitEntry.findOne({committee,provisional:true}).lean();
    assert.deepEqual([member,inactive,borrower].map(m=>projection.basis.find(s=>s.id===m.id).weight),['1200000','300000','1200000']);
    const share=(r,paid,w,prior,expense=0)=>assert.deepEqual([r.interestShare,r.fineShare,r.totalAmount,r.expenseShare,r.personal],
        [amount(22*w),amount(fine*(prior+w/27)),amount(paid+22*w+fine*(prior+w/27)),amount(expense),amount(paid+22*w+fine*(prior+w/27)-expense)]);
    share((await api(b,'summary')).dashboard.member,4000,12,0.4);
    share((await api(v2,'summary')).dashboard.member,4000,12,0.3);
    share((await overview(inactive)).personal,3000,3,0.3);
    share((await overview(extra[2])).personal,0,0,0);
    const report=(await api(a,'summary?year='+Math.floor(p/12)+'&month='+(p%12+1))).dashboard;
    // Member-wise rows include unpaid assessments. The monthly cash report only counts receipts.
    const collected=report.report.annual[p%12];
    assert.deepEqual([report.committee.paid,report.committee.balance,collected.interest,collected.fine,
        report.committee.fine,posted.receipt.fine],['11000.00',amount(6194+2*fine),'594.00',amount(2*fine),amount(2*fine),amount(fine)]);
    console.log('PASS inactive before collection, replay, summaries, monthly collection and zero weight, fine',fine);
    await api(a,'committee/expenses',{operationId:randomUUID(),category:'Test',purpose:'Roster',amount:'5.00',date},201);
    const activeData=(await api(b,'summary')).dashboard.member;
    const inactiveData=(await overview(inactive)).personal;
    share(activeData,4000,12,0.4,1);
    share(inactiveData,3000,3,0.3,1);
    assert.deepEqual([activeData.count,inactiveData.count],[4,3]);
    if(process.argv.includes('--profit-ui'))await browser({...ctx,scenario:async device=>{
        const admin=await device(a),self=await device(b,true);
        const metric=async(page,n)=>{
            await page.wait('[...document.querySelectorAll(".metric b")].some(b=>Number(b.innerText.replace(/[^0-9.]/g,""))==='+amount(n)+')','profit '+n);
        };
        await metric(self,4263+fine*(0.4+12/27));
        await metric(await self.another(),4263+fine*(0.4+12/27));
        await verifyMemberDisplay(self,'active',activeData);
        await go(self,'/history');
        await self.wait('document.querySelector(".profit-history")?.textContent.includes("Provisional")','personal history');
        await go(admin,'/members');
        await admin.wait('document.querySelector(".member-row .status.off")','inactive member');
        await admin.evaluate('document.querySelector(".status.off").closest(".member-row").dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true}))');
        await admin.wait('document.querySelector(".context-menu")','member menu');
        await admin.evaluate('document.querySelector(".context-menu button:last-child").click()');
        await admin.wait('document.querySelector(".loan-actions .category")','inactive details');
        await metric(admin,3065+fine*(0.3+3/27));
        await metric(admin,66);
        if(fine)await metric(admin,fine*(0.3+3/27));
        await verifyMemberDisplay(admin,'inactive',inactiveData);
        console.log('PASS Chrome Member dashboard and Admin inactive details');
    }});
    const expense=await Expense.findOne({committee}).lean();
    const audit=await Transaction.find({committee}).sort({_id:1}).lean();
    assert.equal(expense.shares.length,5);
    assert.ok(expense.shares.some(s=>String(s.member)===inactive.id));
    assert.ok(expense.shares.every(s=>s.amount==='1.00'));
    await status(true);
    share((await overview(inactive)).personal,3000,3,0.3,1);
    await status(false);
    await api(a,'committee/settle',{operationId:randomUUID()},409);
    assert.equal(await Settlement.countDocuments({committee}),0);
    const start=new Date(now);
    start.setUTCFullYear(start.getUTCFullYear()-1);
    await Committee.updateOne({_id:committee},{$set:{duration:1,startedAt:start}});
    const operation={operationId:randomUUID()};
    const save=Settlement.findOneAndUpdate;
    try{
        Settlement.findOneAndUpdate=async()=>{throw Error('Synthetic failure after profit adjustment')};
        await api(a,'committee/settle',operation,500);
    }finally{Settlement.findOneAndUpdate=save}
    assert.equal(await ProfitEntry.countDocuments({committee,kind:'maturity'}),0);
    assert.equal(await Settlement.countDocuments({committee}),0);
    const {rows}=await api(a,'committee/settle',operation);
    const row=rows.find(r=>r.member===inactive.id),debt=rows.find(r=>r.member===borrower.id);
    assert.deepEqual([row.payout,row.status],[amount(2999+162+fine*(0.3+3/11)),'awaiting payout review']);
    const balance=3999+216+fine*(0.3+4/11);
    assert.deepEqual([debt.offset,debt.shortfall,debt.status],
        [amount(Math.min(5400,balance)),amount(Math.max(0,5400-balance)),balance<5400?'pending':'awaiting payout review']);
    const repeated=await api(a,'committee/settle',{operationId:randomUUID()});
    assert.equal(repeated.rows.find(r=>r.member===inactive.id).payout,row.payout);
    assert.equal(await Settlement.countDocuments({committee}),5);
    assert.equal(await ProfitEntry.countDocuments({committee,kind:'maturity'}),1);
    assert.deepEqual(await ProfitEntry.findById(initial._id).lean(),initial);
    assert.deepEqual(await ProfitEntry.findById(projection._id).lean(),projection);
    assert.ok((await overview(inactive)).personal.profitHistory.some(e=>e.status==='Reconciled'&&e.interestDelta==='96.00'));
    assert.deepEqual(await Transaction.find({committee}).sort({_id:1}).lean(),audit);
    assert.deepEqual(await Deposit.find({committee}).sort({_id:1}).lean(),history);
    assert.deepEqual(await Expense.findOne({committee}).lean(),expense);
    console.log('PASS frozen expense roster, reactivation, maturity, pending debt, original history');
}
