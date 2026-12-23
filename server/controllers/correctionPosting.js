import {Deposit,Expense,Loan,Transaction,Settlement,Interest} from '../models/index.js';
import {Change} from '../models/financialCorrection.js';
import {recordProfitCorrection} from './profitLedger.js';
import {cents,decimal} from './money.js';
import {period,requireRule} from './accounting.js';
import {ledger,snapshot,memberOf} from './ledger.js';
import {openPeriod,original,receiptHash,projectDeposits} from './correctionLedger.js';
import {component,revise,redistribute,expenseHash,projectExpenses} from './correctionProjection.js';

export async function source(c,input,session,voteOnly=false){
    const {targetId,targetType,category,sourceRevision}=input;
    const now=new Date(),committee=c._id,expense=targetType==='EXPENSE';
    requireRule((expense||targetType==='DEPOSIT')&&expense===(category==='EXPENSE'),'Invalid target or category',400);
    const d=await (expense?Expense:Deposit).findOne({_id:targetId,committee}).session(session).lean();
    requireRule(d && (expense||d.receipt),'Record unavailable',404);
    const effectiveAt=expense?new Date(d.date+'T00:00:00+05:30'):d.paidAt;
    const p=period(effectiveAt);
    requireRule(openPeriod(c,expense?{...d,paidAt:effectiveAt,receipt:{period:p}}:d,now),'PERIOD_CLOSED');
    requireRule(!await Settlement.exists({committee}).session(session),'Settlement already recorded');
    requireRule(!await Transaction.exists({committee,type:'adjustment'}).session(session)&&
        !await Interest.exists({committee}).session(session),'Unreconciled financial records');
    const hash=expense?expenseHash(d):receiptHash(d);
    const raw=expense?null:original(d);
    if(expense)await projectExpenses([d],session);
    else await projectDeposits([d],session);
    requireRule(sourceRevision===(d.appliedCorrections?.length||0),'SOURCE_CHANGED');
    const current=d.adjustedReceipt||raw;
    const before=expense?d.amount:component(current,category);
    const proposal=decimal(cents(input.proposedAmount));
    const delta=cents(proposal)-cents(before);
    requireRule(delta!==0n,'Amount unchanged',400);
    if(voteOnly){
        requireRule(hash===input.originalHash&&input.period===p&&input.original.amount===before&&
            input.delta===decimal(delta),'SOURCE_CHANGED');
        return;
    }
    const after=expense?null:revise(current,category,proposal);
    if(after){
        requireRule(cents(after.total)>=cents(raw.minimum),'Below original mandatory minimum',422);
        requireRule(cents(after.charge)>=cents(raw.charge)&&cents(after.fine)>=cents(raw.fine)&&
            cents(after.installment)>=cents(raw.installment),'Cannot waive assessed dues',422);
    }
    const state=await snapshot(c,session,now);
    requireRule(!state.life.mature,'Committee matured');
    const cash=state.cash+(expense?-delta:delta);
    requireRule(cash>=0n,'Insufficient available cash',422);
    const shares=expense?redistribute(d.shares,proposal):undefined;
    let loan;
    if(expense){
        const trail=await Transaction.find({committee,type:'expense',resourceId:d._id}).session(session).lean();
        requireRule(trail.length===1&&cents(trail[0].amount)===cents(d.originalAmount||d.amount)&&
            +trail[0].effectiveAt===+effectiveAt,'Expense trail mismatch');
    }else{
        const trail=await Transaction.find({committee,member:d.member,effectiveAt:d.paidAt,
            type:{$in:['deposit','repayment']}}).session(session).lean();
        const deposits=trail.filter(t=>t.type==='deposit'),payments=trail.filter(t=>t.type==='repayment');
        requireRule(deposits.length===1&&String(deposits[0].resourceId)===String(d._id)&&
            cents(deposits[0].amount)===cents(raw.minimum)&&trail.every(t=>t.description==='Receipt '+raw.id)&&
            payments.length===(cents(raw.repayment)?1:0)&&payments.every(t=>String(t.resourceId)===raw.loanId&&
            cents(t.amount)===cents(raw.repayment)),'Receipt audit trail mismatch');
        const borrower=memberOf(state,String(d.member));
        await ledger(state,borrower);
        if(category==='PRINCIPAL_REPAYMENT'){
            loan=state.loans.find(l=>String(l._id)===raw.loanId&&String(l.member)===raw.member);
            requireRule(loan&&loan.issuedAt<=d.paidAt&&borrower.user.active&&
                !state.loans.some(l=>String(l.member)===raw.member&&l.issuedAt>d.paidAt)&&
                !state.deposits.some(x=>String(x.member)===raw.member&&x.paidAt>d.paidAt)&&
                cents(loan.principal)-cents(loan.repaid)===cents(current.remaining),'Loan activity changed');
        }
    }
    const info={targetType,targetId,category,period:p,sourceRevision,originalHash:hash,member:d.member,
        memberName:expense?d.category:raw.name,receipt:expense?d.date:raw.id,proposal,delta:decimal(delta),
        original:{amount:before,total:expense?before:current.total,afterTotal:expense?proposal:after.total}};
    return {info,shares,effectiveAt,loan,cash,state,delta};
}

async function reconcile(state){
    const entries=await Transaction.find({committee:state.c._id,type:'repayment'}).session(state.session).lean();
    const byLoan=new Map(state.loans.map(l=>[String(l._id),{loan:l,raw:0n,paid:0n,audit:0n}]));
    function add(key,member,field,n){
        const x=byLoan.get(String(key));
        requireRule(x&&String(x.loan.member)===String(member),'Unmatched repayment');
        x[field]+=n;
    }
    for(const t of entries)add(t.resourceId,t.member,'audit',cents(t.amount));
    for(const d of state.deposits){
        const r=d.originalReceipt||d.receipt;
        if(cents(r.repayment))add(r.loanId,d.member,'raw',cents(r.repayment));
        if(cents(d.receipt.repayment))add(r.loanId,d.member,'paid',cents(d.receipt.repayment));
    }
    for(const x of byLoan.values())requireRule(x.raw===x.audit&&x.paid===cents(x.loan.repaid),'Principal audit mismatch');
    let capital=0n;
    for(const r of state.rows.values())capital+=r.personal-r.principal;
    requireRule(capital===state.cash,'Capital reconciliation failed');
}
export async function post(row,c,actor,operationId,session){
    const {info,shares,effectiveAt,loan,cash,state,delta}=await source(c,{...row.toObject(),proposedAmount:row.proposal},session);
    requireRule(info.originalHash===row.originalHash&&info.delta===row.delta&&info.period===row.period&&
        info.original.total===row.original.total&&info.original.amount===row.original.amount,'SOURCE_CHANGED');
    await reconcile(state);
    await Change.create([{_id:row._id,committee:c._id,targetId:row.targetId,targetType:row.targetType,
        category:row.category,period:row.period,sequence:row.sourceRevision+1,originalHash:row.originalHash,
        before:info.original.amount,after:row.proposal,delta:row.delta,postedAt:new Date(),effectiveAt,actor,operationId,shares}],{session});
    if(['INTEREST','FINE'].includes(row.category))await recordProfitCorrection(state,row,actor);
    if(loan){
        const repaid=cents(loan.repaid)+delta,stored=Number(decimal(repaid));
        requireRule(repaid>=0n&&repaid<=cents(loan.principal)&&cents(stored)===repaid,'Loan precision unavailable');
        const update=await Loan.updateOne({_id:loan._id,committee:c._id,member:row.member,repaid:loan.repaid},
            {$set:{repaid:stored}},{session,runValidators:true});
        requireRule(update.modifiedCount===1,'Loan changed');
    }
    const check=await snapshot(c,session);
    requireRule(check.cash===cash,'Cash reconciliation failed');
    await reconcile(check);
    for(const r of check.rows.values()){
        requireRule(r.personal>=0n||r.personal>=state.rows.get(r.id).personal,'Additional personal shortfall requires policy',422);
        if(r.id===String(row.member))await ledger(check,r);
    }
}
