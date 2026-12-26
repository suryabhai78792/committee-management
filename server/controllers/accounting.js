import {cents,decimal} from './money.js';

export function requireRule(ok,message,status=409){
    if(!ok)throw Object.assign(new Error(message),{financialStatus:status});
}
const local=d=>new Date(+d+19800000);
export const period=d=>local(d).getUTCFullYear()*12+local(d).getUTCMonth();
export const monthName=p=>Math.floor(p/12)+'-'+String(p%12+1).padStart(2,'0');
export const day=d=>local(d).getUTCDate();
export function policy(c,p){
    const selected=c.policies?.filter(v=>v.from<=p).at(-1);
    requireRule(selected && c.dueDay>=5 && c.dueDay<=28,'Missing historical policy');
    return selected;
}
export function interest(principal,rate){
    return (principal*cents(rate)+5000n)/10000n;
}
export function lifecycle(c,now){
    requireRule(c.duration && c.startedAt && c.openingCash===0 && c.liabilities===0,'Legacy committee requires reconciliation');
    const start=period(c.startedAt),p=period(now);
    const anniversary=local(c.startedAt);
    requireRule(anniversary.getUTCMonth()!==1 || anniversary.getUTCDate()!==29,'Leap-day anniversary requires review');
    let year=1;
    while(year<=c.duration){
        const next=new Date(anniversary);
        next.setUTCFullYear(next.getUTCFullYear()+year);
        if(local(now)<next)break;
        year++;
    }
    return {p,start,year,beforeStart:now<c.startedAt,upcoming:p<start,mature:year>c.duration,end:start+12*c.duration};
}

export function allocate(pool,weights){
    const sum=weights.reduce((a,w)=>a+w.paid,0n);
    requireRule(sum || !pool,'No verified contribution weights');
    const parts=weights.map(({id,paid})=>({id,value:sum?pool*paid/sum:0n,rem:sum?pool*paid%sum:0n}));
    parts.sort((a,b)=>a.rem===b.rem?a.id.localeCompare(b.id):a.rem>b.rem?-1:1);
    let rest=pool-parts.reduce((s,x)=>s+x.value,0n);
    for(const part of parts)if(rest>0n){part.value++;rest--}
    return new Map(parts.map(v=>[v.id,v.value]));
}

export function equalShares(amount,ids){
    requireRule(ids.length && new Set(ids).size===ids.length,'Invalid expense electorate');
    const parts=allocate(amount,ids.map(id=>({id,paid:1n})));
    return [...parts].map(([member,n])=>({member,amount:decimal(n)}));
}

export function capitalBalances(people,deposits,loans,expenses=[]){
    const rows=new Map(people.map(u=>[String(u._id),{id:String(u._id),user:u,paid:0n,count:0,principal:0n,issued:0n,returned:0n}]));
    let income=0n,fines=0n,cash=0n;
    for(const d of deposits){
        const r=rows.get(String(d.member));
        requireRule(r && d.receipt,'Unverified deposit history');
        const capital=cents(d.monthly);
        r.paid+=capital;
        if(capital)r.count++;
        income+=cents(d.interest);
        fines+=cents(d.fine);
        cash+=capital;
    }
    for(const loan of loans){
        const r=rows.get(String(loan.member));
        requireRule(r && loan.approvalId,'Unverified loan history');
        const open=cents(loan.principal)-cents(loan.repaid);
        requireRule(open>=0n && !(r.loan && open),'Unreconciled principal');
        if(open)r.loan=loan;
        r.principal+=open;
        r.issued+=cents(loan.principal);
        r.returned+=cents(loan.repaid);
        cash-=open;
    }
    const weights=[...rows.values()];
    for(const r of weights)r.expenseShare=0n;
    for(const e of expenses){
        const amount=cents(e.amount);
        const expected=equalShares(amount,e.shares.map(s=>String(s.member)));
        requireRule(amount>0n,'Invalid expense');
        for(const [i,s] of e.shares.entries()){
            const r=rows.get(String(s.member));
            requireRule(r && r.id===expected[i].member && s.amount===expected[i].amount,'Expense snapshot mismatch');
            r.expenseShare+=cents(s.amount);
        }
        cash-=amount;
    }
    return {rows,cash:cash+income+fines,income,fines};
}

// Historical cumulative calculation for standalone reconciliation fixtures.
// Runtime statements use the recorded event ledger instead.
export function balances(people,deposits,loans,expenses=[]){
    const {rows,cash,income,fines}=capitalBalances(people,deposits,loans,expenses);
    const weights=[...rows.values()];
    const interests=allocate(income,weights),charges=allocate(fines,weights);
    for(const r of weights){
        r.interestShare=interests.get(r.id);
        r.fineShare=charges.get(r.id);
        r.personal=r.paid+r.interestShare+r.fineShare-r.expenseShare;
    }
    return {rows,cash};
}

export function split(quote,actual){
    const repayment=cents(actual)-cents(quote.minimum);
    requireRule(repayment>=0n,'Below minimum deposit',400);
    const remaining=cents(quote.principal)-repayment;
    requireRule(remaining>=0n,'Repayment exceeds principal',400);
    return {repayment:decimal(repayment),remaining:decimal(remaining)};
}

export const collectionStart=due=>[5,10,15,20,25].includes(due)?Math.max(1,due-5):due-4;
export function quote(c,r,now,assessments){
    const p=period(now),v=policy(c,p);
    const late=Math.max(0,day(now)-c.dueDay);
    const fine=cents(v.daily)*BigInt(late);
    const unpaid=assessments.filter(a=>!a.paidBy && a.period<p && cents(a.amount)>0n);
    const previous=unpaid.reduce((s,a)=>s+cents(a.amount),0n);
    const current=assessments.find(a=>a.period===p);
    const charge=cents(current?.amount??0);
    const installment=cents(r.user.monthlyInstallment);
    const minimum=installment+charge+previous+fine;
    return {member:r.id,name:r.user.name,period:p,month:monthName(p),day:day(now),dueDay:c.dueDay,
        rate:v.rate,daily:v.daily,policyFrom:v.from,basis:current?.basis??'0.00',late,
        installment:decimal(installment),principal:decimal(r.principal),fine:decimal(fine),
        previous:decimal(previous),charge:decimal(charge),minimum:decimal(minimum),
        arrears:unpaid.map(a=>({month:monthName(a.period),amount:a.amount,basis:a.basis,rate:a.rate}))};
}

export function eligibility(r,life,cash,paidThisMonth){
    const limit=cents(r.user.monthlyInstallment)*BigInt(10*life.year);
    const reason=life.beforeStart?'Committee has not started':life.mature?'Committee matured':!r.user.active?'Inactive member':
        r.principal?'Outstanding loan':paidThisMonth?'Full repayment this month':
        !limit?'Installment required':cash<=0n?'Insufficient funds':null;
    return {reason,limit:decimal(limit),available:decimal(cash),eligible:reason?'0.00':decimal(limit<cash?limit:cash)};
}
export function settlement(personal,debt){
    const offset=personal<0n?0n:personal<debt?personal:debt;
    return {balance:decimal(personal),obligations:decimal(debt),offset:decimal(offset),
        shortfall:decimal(debt-offset+(personal<0n?-personal:0n)),payout:decimal(personal<0n?0n:personal-offset),status:debt>personal?'pending':'awaiting payout review'};
}
