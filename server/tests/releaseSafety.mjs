import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import mongoose from 'mongoose';
import {Committee,User,Loan,Transaction,Deposit,Expense,FinancialOperation,Assessment} from '../models/index.js';
import {ProfitEntry,Change,Request} from '../models/financialCorrection.js';
import {period} from '../controllers/accounting.js';

// Process-local accounting clock. Preserve real time for driver timeouts and authentication.
export async function verify({a,b,group,member,api}){
    const NativeDate=Date,midnight=Date.parse('2025-12-31T18:30:00.000Z');
    let clock=midnight-1;
    const committee=group.id,who=member.id,base={committee,member:who};
    const operation=fields=>({...fields,operationId:randomUUID()});
    const overview=()=>api(a,'loans/overview?member='+who);
    const billBody=(q,actual)=>operation({member:who,period:q.period,day:q.day,principal:q.principal,minimum:q.minimum,actual});
    const p=period(new Date(clock));
    await Committee.updateOne({_id:committee},{$set:{duration:1,startedAt:new Date('2025-12-01'),
        dueDay:5,openingCash:0,liabilities:0,financeRevision:0,electorateVersion:0,
        policies:[{from:p,rate:2,daily:1}]}});
    await User.updateOne({_id:who},{$set:{monthlyInstallment:100.01}});
    const loan=await Loan.create({...base,principal:50.25,issuedAt:new Date('2025-12-02'),approvalId:new mongoose.Types.ObjectId()});
    await Transaction.create({...base,type:'loan',amount:loan.principal,resourceId:loan._id,effectiveAt:loan.issuedAt});
    function TestDate(...args){
        if(!new.target)return new NativeDate(clock).toString();
        return new NativeDate(...(args.length?args:[clock]));
    }
    TestDate.prototype=NativeDate.prototype;
    Object.setPrototypeOf(TestDate,NativeDate);
    globalThis.Date=TestDate;
    try{
        const dec=(await overview()).bill;
        assert.deepEqual([dec.month,dec.day,dec.charge,dec.fine,dec.minimum],['2025-12',31,'0.00','26.00','126.01']);
        const payment=billBody(dec,'126.26');
        const {receipt}=await api(a,'deposits',payment);
        assert.deepEqual([receipt.repayment,receipt.remaining],['0.25','50.00']);
        const original=await Deposit.findOne(base).lean();
        const audit=await Transaction.find({committee}).sort({_id:1}).lean();
        const proposal=operation({targetId:String(original._id),targetType:'DEPOSIT',category:'FINE',
            proposedAmount:'26.01',sourceRevision:0,reason:'Synthetic month end'});
        const request=await api(a,'corrections',proposal,201);
        const path='corrections/'+request.id;
        const vote=await api(b,path+'/decision',operation({revision:request.revision,action:'approve'}));
        assert.equal(vote.state,'APPROVED');
        const expense=operation({amount:'0.01',date:'2025-12-31',category:'Test',purpose:'Month end'});
        const create=FinancialOperation.create;
        let crossed;
        try{
            FinancialOperation.create=async function(...args){
                const rows=await create.apply(this,args);
                clock=midnight;
                return rows;
            };
            crossed=await api(a,'committee/expenses',expense,409);
        }finally{FinancialOperation.create=create}
        assert.match(crossed.message,/month/i);
        assert.equal(await Expense.countDocuments({committee}),0);
        await api(a,'operations/'+expense.operationId,undefined,404);
        assert.deepEqual((await api(a,'deposits',payment)).receipt,receipt);
        await api(a,'committee/expenses',expense,400);
        await api(a,'deposits',operation(payment),409);
        await api(a,'assessments',operation({period:p}),409);
        await api(a,path+'/apply',operation({revision:vote.revision,confirm:true}),409);
        assert.equal((await Request.findById(request.id)).state,'EXPIRED');
        await api(a,'corrections',operation(proposal),409);
        assert.equal(await Change.countDocuments({committee}),0);
        assert.deepEqual(await Deposit.findOne(base).lean(),original);
        assert.deepEqual(await Transaction.find({committee}).sort({_id:1}).lean(),audit);
        console.log('PASS exact IST year boundary, in-flight rollback, prior receipt retry, stale queue and expired approved correction');
        const jan=(await overview()).bill;
        assert.deepEqual([jan.month,jan.day,jan.basis,jan.charge,jan.fine,jan.minimum],
            ['2026-01',1,'50.00','1.00','0.00','101.01']);
        const next=billBody(jan,'111.02');
        const payments=await Promise.all([api(a,'deposits',next),api(a,'deposits',next)]);
        assert.deepEqual(payments[0],payments[1]);
        assert.equal(payments[0].receipt.remaining,'39.99');
        const {dashboard}=await api(a,'summary?year=2026&month=1');
        const row=dashboard.report.annual[0];
        assert.deepEqual([row.old,row.charge,row.paid,row.returned,row.outstanding,row.received],
            ['50.00','1.00','100.01','10.01','39.99','111.02']);
        assert.equal(dashboard.committee.balance,'187.03');
        assert.equal((await api(b,'summary')).dashboard.member.personal,'227.02');
        assert.equal(await Assessment.countDocuments(base),1);
        assert.equal(await ProfitEntry.countDocuments({committee,kind:'deposit'}),2);
        assert.equal(await Deposit.countDocuments(base),2);
        console.log('PASS issue-month exemption, old principal, one assessment, installment, fine, repayment and exact 187.03 cash');
        // An unmatched loan mirror must not permit new money movement even before maturity.
        await Transaction.create({...base,type:'loan',amount:loan.principal,resourceId:loan._id,effectiveAt:loan.issuedAt});
        const bad=operation({...expense,date:'2026-01-01'});
        await api(a,'committee/expenses',bad,409);
        await api(a,'operations/'+bad.operationId,undefined,404);
        assert.equal(await Expense.countDocuments({committee}),0);
        console.log('PASS duplicate historical loan mapping blocks new posting without a receipt');
    }finally{globalThis.Date=NativeDate}
}
