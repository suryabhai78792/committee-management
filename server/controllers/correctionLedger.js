import mongoose from 'mongoose';
import {chain} from './correctionProjection.js';
import {createHash} from 'node:crypto';
import {cents,decimal} from './money.js';
import {monthName,period,requireRule,split} from './accounting.js';

const {Schema}=mongoose;
const adjustment=new Schema({
    _id:String,committee:Schema.Types.ObjectId,deposit:Schema.Types.ObjectId,member:Schema.Types.ObjectId,
    loan:String,receipt:String,period:Number,effectiveAt:Date,postedAt:Date,sequence:Number,
    before:String,after:String,delta:String,originalHash:String,category:String
},{versionKey:false});
adjustment.index({committee:1,deposit:1,sequence:1},{unique:true});
export const Adjustment=mongoose.models.DepositAdjustment||mongoose.model('DepositAdjustment',adjustment);

const id=x=>String(x?._id??x);
export function openPeriod(committee,d,now){
    const p=d.receipt.period;
    if(period(now)!==p||d.paidAt>now)return false;
    for(const source of [committee,d,d.receipt]){
        if(source.closedAt||source.reconciledAt||source.closed||source.reconciled||
            ['closed','reconciled','settled'].includes(String(source.status).toLowerCase()))return false;
    }
    return [committee.closedPeriods,committee.reconciledPeriods].every(list=>list==null||
        (Array.isArray(list)&&list.every(entry=>
            (typeof entry==='string'||Number.isInteger(entry))&&String(entry)!==String(p)&&entry!==monthName(p))));
}
export function receiptHash(d){
    return createHash('sha256').update(JSON.stringify([id(d),id(d.committee),id(d.member),d.month,d.year,d.monthly,
        d.interest,d.fine,d.paymentStatus,d.assessedTotal,d.paidAt,d.receipt,d.__v,d.updatedAt])).digest('hex');
}
export function original(d){
    const r=d.receipt;
    requireRule(r?.id && r.member===id(d.member) && r.committee===id(d.committee) &&
        d.paidAt instanceof Date && +d.paidAt===Date.parse(r.paidAt) && period(d.paidAt)===r.period &&
        r.period===d.year*12+d.month-1 && d.paymentStatus==='Paid' && !d.loan && !d.back && !d.received,
        'Receipt needs reconciliation');
    requireRule(cents(d.monthly)===cents(r.installment) && cents(d.fine)===cents(r.fine) &&
        cents(d.interest)===cents(r.charge)+cents(r.previous) &&
        cents(d.assessedTotal)===cents(r.minimum) && cents(d.monthly)+cents(d.interest)+cents(d.fine)===cents(r.minimum),
        'Receipt components do not reconcile');
    const allocation=split(r,r.total);
    requireRule(allocation.repayment===r.repayment && allocation.remaining===r.remaining,'Invalid receipt allocation');
    return r;
}

// Only in-memory lean views are changed. Receipt history keeps the original alongside every offset.
export async function projectDeposits(rows,session,{effective=false,transactions}={}){
    if(!rows.length)return rows;
    const entries=await Adjustment.find({deposit:{$in:rows.map(d=>d._id)}}).sort({sequence:1}).session(session??null).lean();
    const byId=new Map(rows.map(d=>[id(d),d]));
    for(const a of entries){
        const d=byId.get(id(a.deposit)),r=original(d);
        const before=d.adjustedReceipt||r;
        requireRule(a.originalHash===receiptHash(d)&&id(a.committee)===id(d.committee)&&id(a.member)===id(d.member)&&
            a.receipt===r.id&&a.loan===r.loanId&&a.period===r.period&&+a.effectiveAt===+d.paidAt&&
            a.sequence===(d.appliedCorrections?.length??0)+1&&before.total===a.before&&
            a.delta===decimal(cents(a.after)-cents(a.before))&&a.category==='principal','Correction chain mismatch');
        d.adjustedReceipt={...r,total:a.after,...split(r,a.after)};
        (d.appliedCorrections??=[]).push({id:a._id,delta:a.delta,total:a.after,postedAt:a.postedAt});
    }
    await chain(rows,'DEPOSIT',session,receiptHash);
    for(const d of rows){
        if(!d.adjustedReceipt)continue;
        const r=original(d);
        if(transactions && r.loanId){
            const matching=transactions.filter(t=>t.type==='repayment'&&id(t.member)===r.member&&
                id(t.resourceId)===r.loanId&&+t.effectiveAt===+d.paidAt);
            requireRule(matching.length===(cents(r.repayment)?1:0)&&
                (!matching.length||cents(matching[0].amount)===cents(r.repayment)),'Repayment trail mismatch');
            if(matching.length)transactions.splice(transactions.indexOf(matching[0]),1);
            if(cents(d.adjustedReceipt.repayment))transactions.push({type:'repayment',committee:d.committee,
                member:d.member,resourceId:r.loanId,effectiveAt:d.paidAt,amount:d.adjustedReceipt.repayment});
        }
        if(effective){
            const view=d.adjustedReceipt;
            d.originalReceipt=r;
            d.receipt=view;
            d.monthly=view.installment;
            d.interest=decimal(cents(view.charge)+cents(view.previous));
            d.fine=view.fine;
            d.assessedTotal=view.minimum;
        }
    }
    return rows;
}
