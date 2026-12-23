import {ProfitEntry} from '../models/financialCorrection.js';
import {allocate,requireRule} from './accounting.js';
import {cents,decimal} from './money.js';
import {isDeepStrictEqual} from 'node:util';

const verify=ok=>requireRule(ok,'Profit allocation evidence needs reconciliation');
const key=(committee,receipt,source)=>[committee,receipt,source].join(':');
const pools=r=>({interest:decimal(cents(r.charge)+cents(r.previous)),fine:r.fine});

// The current unpaid slot remains scheduled. Missed earlier slots never roll forward.
export function captureBasis({rows,deposits,c,life},receipt){
    const current=new Set(deposits.filter(d=>d.receipt.period===life.p).map(d=>String(d.member)));
    current.add(receipt.member);
    const provisional=!!c.projectedProfits || [...rows.values()].some(r=>!r.user.active);
    const basis=[...rows.values()].map(({id,user,paid})=>{
        const actual=paid+(receipt.member===id?cents(receipt.installment):0n);
        const slots=provisional && user.active?Math.max(0,life.end-life.p-Number(current.has(id))):0;
        const installment=cents(user.monthlyInstallment??0);
        return {id,active:user.active,actual:String(actual),slots,installment:String(installment),
            weight:String(actual+BigInt(slots)*installment)};
    }).sort((a,b)=>a.id.localeCompare(b.id));
    return {basis,provisional};
}

export function distribute({basis,interest,fine}){
    verify(basis.length && new Set(basis.map(w=>w.id)).size===basis.length);
    const weights=basis.map(w=>({id:w.id,paid:BigInt(w.weight)}));
    verify(weights.every(w=>w.paid>=0n));
    const i=allocate(cents(interest),weights),f=allocate(cents(fine),weights);
    return weights.map(({id})=>({id,interest:decimal(i.get(id)),fine:decimal(f.get(id))}));
}

function verifyBasis(event){
    verify(typeof event.provisional==='boolean' && event.at instanceof Date);
    for(const w of event.basis){
        verify(typeof w.active==='boolean' && Number.isInteger(w.slots) && w.slots>=0 && w.slots<=36 &&
            (!w.slots || (event.provisional && w.active)) &&
            [w.actual,w.installment,w.weight].every(n=>typeof n==='string' && /^\d+$/.test(n)) &&
            BigInt(w.weight)===BigInt(w.actual)+BigInt(w.slots)*BigInt(w.installment));
    }
}

export async function recordProfit(state,r){
    const committee=state.c._id,receipt=r.id;
    const event={_id:key(committee,receipt,'deposit'),committee,receipt,source:'deposit',
        kind:'deposit',actor:r.actor,at:state.now,...captureBasis(state,r),...pools(r)};
    await ProfitEntry.create([{...event,shares:distribute(event)}],{session:state.session});
}

// A correction replaces the effective source amount, never the original event basis.
export async function recordProfitCorrection(state,row,actor){
    const d=state.deposits.find(v=>String(v._id)===String(row.targetId));
    const committee=state.c._id,receipt=d.receipt.id,source=String(row._id);
    const prior=state.profitEvents.get(receipt);
    verify(prior);
    const amounts=pools(d.receipt);
    if(row.category==='FINE')amounts.fine=row.proposal;
    else amounts.interest=decimal(cents(d.receipt.previous)+cents(row.proposal));
    const event={_id:key(committee,receipt,source),committee,receipt,source,kind:'correction',actor,
        at:new Date(),basis:prior.basis,provisional:prior.provisional,...amounts};
    await ProfitEntry.create([{...event,shares:distribute(event)}],{session:state.session});
}

export function finalAllocation(event,rows){
    const basis=event.basis.map(({id})=>{
        verify(rows.has(id));
        return {id,weight:String(rows.get(id).paid)};
    });
    const shares=distribute({...event,basis}).map((s,i)=>{
        const old=event.shares[i];
        return {...s,interestDelta:decimal(cents(s.interest)-cents(old.interest)),
            fineDelta:decimal(cents(s.fine)-cents(old.fine))};
    });
    return {basis,shares};
}

export async function applyProfit(state){
    const {rows,life,c,deposits,session}=state,committee=c._id;
    const list=await ProfitEntry.find({committee}).session(session).lean();
    const entries=new Map(list.map(e=>[e._id,e]));
    state.profitEvents=new Map();
    state.adjustments=[];
    for(const r of rows.values()){
        r.interestShare=r.fineShare=0n;
        r.profitHistory=[];
    }
    for(const d of deposits){
        const raw=d.originalReceipt||d.receipt,receipt=raw.id;
        const take=source=>{
            const id=key(committee,receipt,source),e=entries.get(id);
            entries.delete(id);
            if(e)verify(e.source===source && e.receipt===receipt);
            return e;
        };
        let event=take('deposit');
        if(!event){
            // No retrospective construction of missing historical bases.
            verify(!raw.profitVersion && !cents(d.interest) && !cents(d.fine));
            continue;
        }
        const original=pools(raw);
        verifyBasis(event);
        verify(event.kind==='deposit' && +event.at===+d.paidAt && String(event.actor)===String(raw.actor) &&
            event.interest===original.interest && event.fine===original.fine &&
            isDeepStrictEqual(distribute(event),event.shares));
        const posted=event.at;
        for(const a of d.appliedCorrections||[]){
            if(!['FINE','INTEREST'].includes(a.category))continue;
            const next=take(String(a.id));
            const interest=a.category==='INTEREST'?decimal(cents(raw.previous)+cents(a.after)):event.interest;
            const fine=a.category==='FINE'?a.after:event.fine;
            verify(next?.kind==='correction' && next.provisional===event.provisional &&
                isDeepStrictEqual(next.basis,event.basis) && next.interest===interest && next.fine===fine &&
                isDeepStrictEqual(distribute(next),next.shares));
            event=next;
        }
        verify(cents(event.interest)===cents(d.interest) && cents(event.fine)===cents(d.fine));
        state.profitEvents.set(receipt,event);
        if(!cents(event.interest) && !cents(event.fine))continue;
        const saved=take('maturity');
        const final=event.provisional && life.mature?finalAllocation(event,rows):null;
        if(saved){
            verify(final && saved.kind==='maturity' && saved.interest===event.interest && saved.fine===event.fine &&
                isDeepStrictEqual(saved.basis,final.basis) && isDeepStrictEqual(saved.shares,final.shares));
        }else if(final){
            state.adjustments.push({_id:key(committee,receipt,'maturity'),committee,receipt,kind:'maturity',
                source:'maturity',at:state.now,provisional:false,interest:event.interest,fine:event.fine,...final});
        }
        const status=saved?'Reconciled':final?'Maturity preview':event.provisional?'Provisional':'Final';
        for(const share of final?.shares||event.shares){
            const r=rows.get(share.id);
            verify(r);
            r.interestShare+=cents(share.interest);
            r.fineShare+=cents(share.fine);
            r.profitHistory.push({posted,status,interest:share.interest,fine:share.fine,
                interestDelta:share.interestDelta,fineDelta:share.fineDelta,corrected:event.kind==='correction'});
        }
    }
    verify(entries.size===0);
    let capital=0n;
    for(const r of rows.values()){
        r.personal=r.paid+r.interestShare+r.fineShare-r.expenseShare;
        r.profitHistory.sort((a,b)=>b.posted-a.posted);
        capital+=r.personal-r.principal;
    }
    verify(capital===state.cash);
}
