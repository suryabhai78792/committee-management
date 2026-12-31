import mongoose from 'mongoose';
import {recordFinanceEvent} from './financeEvents.js';
import {Notification} from '../models/index.js';
import {postExpense} from './expenses.js';
import {recordProfit} from './profitLedger.js';
import {createHash,randomUUID} from 'node:crypto';
import {Loan,Deposit,Transaction,FinancialOperation,ActivityLog,Committee,Approval,Assessment} from '../models/index.js';
import {cents,decimal} from './money.js';
import {requireRule,period,policy,collectionStart,quote,split} from './accounting.js';
import {snapshot,ledger,voting,details,memberOf,settle} from './ledger.js';
const operationKey=(req,key)=>[req.user.selectedCommittee._id,req.user._id,key].join(':');
const validKey=k=>typeof k==='string' && /^[\w-]{16,80}$/.test(k);
export async function status(req,res){
    const key=req.params.key;
    const filter={_id:operationKey(req,key)};
    if(req.user.role==='Member')filter['result.approved']=true;
    const found=validKey(key) && await FinancialOperation.exists(filter);
    res.set('Cache-Control','private, no-store').status(found?200:404).json({confirmed:Boolean(found)});
}

async function post(req,type,session){
    const filter={_id:req.user.selectedCommittee._id};
    if(req.user.role==='Admin')filter.admin=req.user._id;
    const c=await Committee.findOneAndUpdate(filter,{$inc:{financeRevision:1}},{new:true,session});
    requireRule(c,'Committee unavailable',403);
    const b=req.body,now=new Date(),committee=c._id;
    const state=await snapshot(c,session,now);
    const {life}=state;
    requireRule(!life.upcoming && (!life.beforeStart || type==='deposit'),'Committee has not started');
    if(type==='assess'){
        requireRule(b.period===life.p,'Stale assessment month');
        for(const r of state.rows.values())await ledger(state,r,true);
        return {code:200,result:{through:life.p}};
    }
    if(type==='settle')return {code:200,result:await settle(state,req.user._id)};
    requireRule(!life.mature,'Committee matured');
    if(type==='expense'){
        requireRule(req.user.role==='Admin','Admin required',403);
        const response=await postExpense(state,req.user._id,b);
        const updated=await snapshot(c,session,now);
        requireRule(updated.cash===state.cash-cents(b.amount),'Expense reconciliation failed');
        return response;
    }
    if(type==='vote'){
        const request=state.requests.find(a=>String(a._id)===b.requestId);
        requireRule(request,'Request unavailable',404);
        const r=memberOf(state,String(request.member));
        const v=voting(state,r,request),id=String(req.user._id);
        requireRule(v.electorate.includes(id),'Not an eligible voter',403);
        requireRule(v.valid,'Membership changed. Request fresh approval');
        requireRule(!v.votes.has(id),'Vote already recorded',409);
        await Approval.updateOne({_id:request._id,committee},{$addToSet:{votes:id}},{session});
        return {code:200,result:{approved:true}};
    }
    const r=memberOf(state,b.member);
    requireRule(r.user.active,'Inactive member',403);
    const member=r.id,base={committee,member};
    const info=details(state,r);
    const audit={...base,actor:req.user._id,effectiveAt:now};
    if(type==='request'){
        const n=cents(b.amount);
        requireRule(n>0n && n<=cents(info.eligible),info.reason||'Limit or available funds exceeded',400);
        const {electorate}=voting(state,r);
        requireRule(electorate.length,'No eligible voters');
        await Approval.updateMany({...base,state:'open'},{$set:{state:'superseded'}},{session});
        const [request]=await Approval.create([{...base,amount:decimal(n),electorate,version:c.electorateVersion}],{session});
        await Notification.insertMany(electorate.map(user=>({user,committee,type:'loan',
            title:'Loan approval request',body:'₹'+decimal(n)+' · Review the pending action on Home.'})),{session});
        return {code:201,result:{requestId:request.id}};
    }
    if(type==='loan'){
        requireRule(info.request?.ready && b.requestId===info.request.id && b.amount===info.request.amount,'Loan needs fresh approval and funds');
        const result=await Approval.updateOne({...base,_id:b.requestId,state:'open'},{$set:{state:'issued'}},{session});
        requireRule(result.modifiedCount===1,'Already distributed');
        const principal=Number(info.request.amount);
        const [loan]=await Loan.create([{...base,principal,approvalId:b.requestId,issuedAt:now,interestRate:policy(c,life.p).rate}],{session});
        await Transaction.create([{...audit,type:'loan',amount:principal,description:'Approved loan',resourceId:loan._id}],{session});
        await Notification.create([{user:member,committee,type:'loan',title:'Approved loan issued',
            body:'₹'+info.request.amount+' · '+c.name}],{session});
        return {code:201,result:{loan}};
    }
    requireRule(type==='deposit' && !info.paid,'Already collected');
    const items=await ledger(state,r,true);
    const bill=quote(c,r,now,items);
    requireRule(bill.day>=collectionStart(c.dueDay),'Collection window has not opened');
    requireRule(cents(bill.installment)>0n,'Installment not configured');
    requireRule(b.period===life.p && b.minimum===bill.minimum && b.principal===bill.principal &&
        b.day===bill.day,'Amount or payment date changed. Refresh the bill');
    const allocation=split(bill,b.actual);
    const total=decimal(cents(b.actual));
    const id=randomUUID();
    const receipt={...bill,...allocation,id,profitVersion:1,committee:String(committee),committeeName:c.name,
        actor:String(req.user._id),paidAt:now.toISOString(),total,loanId:r.loan?String(r.loan._id):null};
    const due=items.filter(a=>!a.paidBy && a.period<=life.p);
    if(due.length){
        const collected=await Assessment.updateMany({...base,_id:{$in:due.map(a=>a._id)},paidBy:null},
            {$set:{paidBy:id}},{session});
        requireRule(collected.modifiedCount===due.length,'Interest already collected');
    }
    const interestPaid=cents(bill.charge)+cents(bill.previous);
    const periodFields={year:Math.floor(life.p/12),month:life.p%12+1};
    const [deposit]=await Deposit.create([{...base,...periodFields,monthly:Number(bill.installment),
        interest:Number(decimal(interestPaid)),fine:Number(bill.fine),paidAt:now,
        paymentStatus:'Paid',assessedTotal:Number(bill.minimum),receipt}],{session});
    if(cents(allocation.repayment)){
        const repaid=Number(decimal(cents(r.loan.repaid)+cents(allocation.repayment)));
        const updated=await Loan.updateOne({...base,_id:r.loan._id,repaid:r.loan.repaid},{$set:{repaid}},{session});
        requireRule(updated.modifiedCount===1,'Principal changed');
        await Transaction.create([{...audit,type:'repayment',amount:Number(allocation.repayment),
            resourceId:r.loan._id,description:'Receipt '+id}],{session});
    }
    await Transaction.create([{...audit,type:'deposit',amount:Number(bill.minimum),resourceId:deposit._id,description:'Receipt '+id}],{session});
    await recordProfit(state,receipt);
    await Notification.create([{user:member,committee,type:'payment',title:'Deposit confirmed',
        body:['Receipt '+id,'Installment ₹'+bill.installment,'Repayment ₹'+allocation.repayment,
            'Interest ₹'+decimal(interestPaid),'Fine ₹'+bill.fine,'Total ₹'+total].join(' · ')}],{session});
    await ActivityLog.create([{committee,actor:req.user._id,action:'deposit.saved',details:{member,...periodFields,id}}],{session});
    // Reconcile the new contribution weights inside the same snapshot before commit.
    const updated=await snapshot(c,session,now);
    requireRule(updated.cash===state.cash+cents(total),'Cash reconciliation failed');
    return {code:200,result:{receipt}};
}

export const write=type=>async(req,res)=>{
    const key=req.get('Idempotency-Key')??req.body.operationId;
    if(!validKey(key))return res.status(400).json({message:'Invalid operation ID'});
    const _id=operationKey(req,key);
    const digest=createHash('sha256').update(JSON.stringify([type,req.params.id,Object.entries(req.body).sort(([a],[b])=>a.localeCompare(b))])).digest('hex');
    const reply=record=>{
        if(record.digest!==digest)return res.status(409).json({message:'Operation ID already used with different input'});
        res.locals?.notifyCommitted?.();
        return res.status(record.code).json(record.result);
    };
    try{
        const start=period(new Date());
        const receipt=await mongoose.connection.transaction(async session=>{
            const existing=await FinancialOperation.findById(_id).session(session).lean();
            if(existing)return existing;
            const {code,result}=await post(req,type,session);
            const resource={deposit:'deposits',expense:'committee',assess:'assessment',settle:'committee'}[type]||'loans';
            await recordFinanceEvent(req.user.selectedCommittee._id,session,resource);
            const record={_id,digest,code,result:JSON.parse(JSON.stringify(result))};
            await FinancialOperation.create([record],{session});
            requireRule(period(new Date())===start,'Accounting month changed. Refresh before retrying.');
            return record;
        },{readConcern:{level:'snapshot'},writeConcern:{w:'majority'}});
        return reply(receipt);
    }catch(e){
        if(e.code===11000 || e.financialStatus){
            const existing=await FinancialOperation.findById(_id).lean();
            if(existing)return reply(existing);
            return res.status(e.financialStatus||409).json({message:e.financialStatus?e.message:'Record already exists'});
        }
        if(e instanceof RangeError)return res.status(400).json({message:'Use non-negative amounts with at most two decimal places'});
        throw e;
    }
};
