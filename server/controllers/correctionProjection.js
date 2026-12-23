import {createHash} from 'node:crypto';
import {Change} from '../models/financialCorrection.js';
import {cents,decimal} from './money.js';
import {equalShares,period,requireRule} from './accounting.js';

const keys=new Map([['INSTALLMENT','installment'],['INTEREST','charge'],['FINE','fine'],['PRINCIPAL_REPAYMENT','repayment']]);
export function component(receipt,category){
    const key=keys.get(category);
    requireRule(key,'Invalid deposit category',400);
    return receipt[key];
}
// Correct one collection. Never move cash between components or change arrears.
export function revise(receipt,category,value){
    const before=cents(component(receipt,category)),after=cents(value);
    requireRule(before!==after,'Amount unchanged',400);
    const r={...receipt,[keys.get(category)]:decimal(after)};
    const repayment=cents(r.repayment),principal=cents(r.principal);
    requireRule(repayment<=principal && (category!=='PRINCIPAL_REPAYMENT'||r.loanId),'Invalid loan principal',422);
    requireRule(cents(r.installment)>0n,'Installment reversal needs a separate rule',422);
    r.minimum=decimal(cents(r.installment)+cents(r.previous)+cents(r.charge)+cents(r.fine));
    r.remaining=decimal(principal-repayment);
    r.total=decimal(cents(r.minimum)+repayment);
    cents(r.total);
    return r;
}
export function expenseHash(e){
    return createHash('sha256').update(JSON.stringify([e._id,e.committee,e.actor,e.postedAt,e.date,
        e.category,e.purpose,e.amount,e.shares.map(s=>[String(s.member),s.amount])])).digest('hex');
}
export function redistribute(shares,amount){
    const n=cents(amount);
    requireRule(n>0n,'Full expense reversal requires a separate rule',422);
    return equalShares(n,shares.map(s=>String(s.member)));
}
export async function chain(rows,type,session,hash){
    if(!rows.length)return;
    const targets=new Map(rows.map(r=>[String(r._id),r]));
    const entries=await Change.find({targetType:type,targetId:{$in:rows.map(r=>r._id)}})
        .sort({sequence:1}).session(session??null).lean();
    for(const a of entries){
        const r=targets.get(String(a.targetId)),expense=type==='EXPENSE';
        const source=expense?new Date(r.date+'T00:00:00+05:30'):r.paidAt;
        const current=r.adjustedReceipt||r.receipt;
        const before=expense?r.effectiveAmount||r.amount:component(current,a.category);
        requireRule(a.originalHash===hash(r)&&String(a.committee)===String(r.committee)&&
            a.period===period(source)&&+a.effectiveAt===+source&&a.sequence===(r.appliedCorrections?.length||0)+1&&
            a.before===before&&a.delta===decimal(cents(a.after)-cents(before)),'Invalid correction chain');
        if(expense){
            const shares=redistribute(r.shares,a.after);
            requireRule(a.category==='EXPENSE'&&JSON.stringify(shares)===JSON.stringify(a.shares),'Expense allocation mismatch');
            r.effectiveAmount=a.after;
            r.effectiveShares=shares;
        }else{
            r.adjustedReceipt=revise(current,a.category,a.after);
            for(const key of ['installment','charge','fine'])
                requireRule(cents(r.adjustedReceipt[key])>=cents(r.receipt[key]),'Invalid assessed amount adjustment');
        }
        (r.appliedCorrections??=[]).push({id:a._id,category:a.category,before,after:a.after,delta:a.delta,
            total:expense?a.after:r.adjustedReceipt.total,postedAt:a.postedAt});
    }
}
export async function projectExpenses(rows,session){
    for(const e of rows){
        const expected=redistribute(e.shares,e.amount);
        requireRule(e.shares.every((s,i)=>String(s.member)===expected[i].member&&s.amount===expected[i].amount),
            'Original expense allocation mismatch');
    }
    await chain(rows,'EXPENSE',session,expenseHash);
    for(const e of rows)if(e.effectiveShares){
        e.originalAmount=e.amount;
        e.originalShares=e.shares;
        e.amount=e.effectiveAmount;
        e.shares=e.effectiveShares;
    }
    return rows;
}
