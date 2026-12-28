import {cents,decimal} from './money.js';

const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'});
export function dailyCollection({committee,deposits,loans,transactions,interest,expenses=[],people},now,monthly=false){
    const date=calendar.format(now),month=date.slice(0,7);
    const unavailable={date};
    const seen=new Set(),payments=new Map();
    const paidMembers=new Set();
    let installment=0n,repayment=0n,charges=0n,fines=0n;
    let before=0n,today=0n,latest=0n,issued=0n,last=-1,tied=false;
    const key=(member,loan,time)=>[member,loan,+time].join('/');
    function day(row,time){
        if(String(row.committee)!==String(committee._id) || !(time instanceof Date) || time>now)
            throw new RangeError('Invalid collection record');
        return calendar.format(time);
    }
    try{
        if(interest.some(i=>i.amount && (!i.year || !i.month || i.year+'-'+String(i.month).padStart(2,'0')===month)))return unavailable;
        for(const t of transactions){
            if(!day(t,t.effectiveAt).startsWith(month))continue;
            const id=key(t.member,t.resourceId,t.effectiveAt);
            if(t.type!=='repayment' || payments.has(id))return unavailable;
            payments.set(id,cents(t.amount));
        }
        for(const d of deposits){
            const paid=day(d,d.paidAt);
            if(!paid.startsWith(month))continue;
            const r=d.receipt;
            if(!r?.id || seen.has(r.id) || d.paymentStatus!=='Paid' || d.back || d.received || d.loan ||
                r.committee!==String(committee._id) || r.member!==String(d.member) ||
                Date.parse(r.paidAt)!==+d.paidAt)return unavailable;
            seen.add(r.id);
            const principal=cents(r.repayment),id=key(d.member,r.loanId,d.paidAt);
            if(principal){
                if(payments.get(id)!==principal)return unavailable;
                payments.delete(id);
            }
            // The receipt already includes the principal recorded in the audit trail.
            const total=cents(d.monthly)+cents(d.interest)+cents(d.fine)+principal;
            if(total!==cents(r.total) || total-principal!==cents(r.minimum))return unavailable;
            if(monthly){
                if(cents(d.monthly))paidMembers.add(String(d.member));
                installment+=cents(d.monthly);
                repayment+=principal;
                charges+=cents(d.interest);
                fines+=cents(d.fine);
            }
            if(paid!==date){before+=total;continue}
            today+=total;
            if(+d.paidAt===last)tied=true;
            if(+d.paidAt>last){last=+d.paidAt;latest=total;tied=false}
        }
        if(payments.size || (tied&&!monthly))return unavailable;
        for(const l of loans){
            if(!day(l,l.issuedAt).startsWith(month))continue;
            if(!l.approvalId || seen.has(String(l.approvalId)))return unavailable;
            seen.add(String(l.approvalId));
            issued+=cents(l.principal);
        }
        if(monthly){
            const roster=new Set(people.filter(p=>p.active).map(p=>String(p._id)));
            const paidActive=[...paidMembers].filter(id=>roster.has(id)).length;
            const received=installment+repayment+charges+fines;
            return {date,members:paidActive+'/'+roster.size,
                amounts:[installment,repayment,charges,fines,received,issued,received-issued].map(decimal)};
        }
        let spent=0n;
        for(const e of expenses){
            if(String(e.committee)!==String(committee._id) || e.date>date)return unavailable;
            if(e.date.startsWith(month))spent+=cents(e.amount);
        }
        return {date,before:decimal(before),earlier:decimal(today-latest),latest:decimal(latest),
            ...(spent?{expense:decimal(spent)}:{}),
            today:decimal(today),issued:decimal(issued),available:decimal(before+today-issued-spent)};
    }catch(error){
        if(error instanceof RangeError)return unavailable;
        throw error;
    }
}
