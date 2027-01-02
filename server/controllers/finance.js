import mongoose from 'mongoose';
import {distribution} from './distribution.js';
import {dailyCollection} from './dailyCollection.js';
import {original as validateReceipt,projectDeposits} from './correctionLedger.js';
import {projectExpenses} from './correctionProjection.js';
import {Committee,Deposit,Expense,Loan,Interest,Transaction,User} from '../models/index.js';

import {cents,decimal} from './money.js';
export {cents,decimal} from './money.js';
import {period,interest as chargeFor,policy} from './accounting.js';
import {snapshot,accountView,memberOf,memberSubtotal} from './ledger.js';
const keys=['paid','interest','fine','returned','issued','old','received','net','remaining','outstanding','due','basis','charge','expense'];
function blank(){
    return Object.fromEntries(keys.map(k=>[k,0n]));
}
function sum(rows){
    const total=blank();
    for(const row of rows) for(const k of keys)
        total[k]=row[k]==null || total[k]==null ? null : total[k]+row[k];
    return total;
}
const wire=data=>JSON.parse(JSON.stringify(data,(_,v)=>typeof v==='bigint'?decimal(v):v));

export function register(rows){
    const fields=['monthly','loan','interest','fine','received','back'];
    const totals=Object.fromEntries([...fields,'total'].map(k=>[k,0n]));
    const entries=rows.map(row=>{
        const values=Object.fromEntries(fields.map(k=>[k,cents(row[k]??0)]));
        values.total=values.monthly+values.loan+values.interest+values.fine;
        if(row.adjustedReceipt){
            const r=row.adjustedReceipt;
            values.monthly=cents(r.installment);
            values.interest=cents(r.charge)+cents(r.previous);
            values.fine=cents(r.fine);
        }
        // Receipt deposits leave the legacy cash fields at zero. Project the
        // approved allocation without adding repayment to the paid total again.
        if(row.receipt){
            const receipt=row.adjustedReceipt||row.receipt;
            values.loan=cents(receipt.repayment);
            values.received=values.total=cents(receipt.total);
        }
        for(const key of Object.keys(values))totals[key]+=values[key];
        return values;
    });
    return wire({entries,totals});
}

// Both inputs have already been projected through applied corrections.
// Member totals alone cannot identify a repayment moved to another loan or date.
function reconcileReceipts(deposits,loans,transactions){
    const periods=new Set(),receipts=new Set(),expected=new Map();
    const byLoan=new Map(loans.map(l=>[String(l._id),{loan:l,paid:0n}]));
    const check=ok=>{if(!ok)throw new RangeError('Financial records need reconciliation')};
    for(const d of deposits){
        const r=validateReceipt(d),key=d.member+':'+r.period;
        check(!receipts.has(r.id) && !periods.has(key));
        receipts.add(r.id);
        periods.add(key);
        const amount=cents(r.repayment);
        if(!amount)continue;
        const item=byLoan.get(String(r.loanId));
        check(item && String(item.loan.member)===String(d.member) && item.loan.issuedAt<=d.paidAt);
        item.paid+=amount;
        expected.set(r.loanId+':'+(+d.paidAt),amount);
    }
    for(const t of transactions){
        if(t.type!=='repayment')continue;
        const key=t.resourceId+':'+(+t.effectiveAt);
        check(expected.get(key)===cents(t.amount) &&
            String(byLoan.get(String(t.resourceId)).loan.member)===String(t.member));
        expected.delete(key);
    }
    check(!expected.size);
    for(const {loan,paid} of byLoan.values())check(paid===cents(loan.repaid));
}

export function calculate({committee,people,deposits,loans,interest,transactions,expenses=[]},user,year,month,now=new Date(),shared=false){
    if(committee.duration)reconcileReceipts(deposits,loans,transactions);
    const accounts=new Map();
    function account(id){
        const key=String(id);
        if(!accounts.has(key)) accounts.set(key,{id:key,months:new Map(),count:0,repaid:0n,distributed:0n,returned:0n});
        return accounts.get(key);
    }
    for(const person of people)account(person._id).person=person;
    function entry(item,index){
        if(!Number.isInteger(index))throw new RangeError('Missing period');
        const {months}=account(item.member);
        if(!months.has(index))months.set(index,blank());
        return months.get(index);
    }
    // Expense documents are authoritative. Transaction mirrors are audit-only.
    for(const expense of expenses){
        const [y,m]=expense.date.split('-').map(Number);
        for(const share of expense.shares)entry(share,y*12+m-1).expense+=cents(share.amount);
    }
    let uncertain=false;
    for(const d of deposits){
        const r=entry(d,d.year*12+d.month-1);
        const installment=cents(d.monthly);
        if(installment)account(d.member).count++;
        r.paid+=installment;
        r.interest+=cents(d.interest);
        if(r.interest>0n)r.depositInterest=true;
        r.fine+=cents(d.fine??0);
        if(d.loan || d.back || d.received){uncertain=true;r.ambiguous=true}
        if(d.paidAt)r.date=new Date(+d.paidAt+19800000).toISOString().slice(0,10);
        if(d.receipt)r.carried=cents(d.receipt.previous);
        if(d.assessedTotal!=null)r.assessment=cents(d.assessedTotal);
        if(d.paymentStatus)r.status=d.paymentStatus;
    }
    for(const i of interest){
        const r=entry(i,i.year*12+i.month-1);
        if(r.depositInterest && i.amount>0){uncertain=true;r.ambiguous=true;r.interest=null}
        if(r.interest!=null)r.interest+=cents(i.amount);
    }
    for(const l of loans){
        const a=account(l.member);
        const amount=cents(l.principal),returned=cents(l.repaid);
        if(returned>amount)throw new RangeError('Loan overpaid');
        entry(l,period(l.issuedAt)).issued+=amount;
        a.distributed+=amount;
        a.repaid+=returned;
    }
    for(const t of transactions){
        if(t.type==='expense')continue;
        if(t.type==='adjustment'){uncertain=true;entry(t,period(t.effectiveAt)).ambiguous=true;continue}
        const amount=cents(t.amount);
        entry(t,period(t.effectiveAt)).returned+=amount;
        account(t.member).returned+=amount;
    }
    const rateOK=committee.monthlyInterestRate===2;
    const rows=[...accounts.values()];
    for(const a of rows){
        let balance=0n;
        a.mismatch=a.repaid!==a.returned;
        for(const [index,r] of [...a.months].sort(([i],[j])=>i-j)){
            r.old=balance;
            r.remaining=balance-r.returned;
            balance=r.outstanding=r.remaining+r.issued;
            if(balance<0n)a.mismatch=true;
            if(r.remaining<0n)r.remaining=committee.duration?0n:null;
            r.received=r.ambiguous?null:r.paid+r.interest+r.fine+r.returned;
            r.net=r.received==null?null:r.received-r.issued-r.expense;
        }
    }
    function at(a,index){
        const r={...blank()};
        for(const [i,item] of a.months){
            if(i<index)r.old+=item.issued-item.returned;
        }
        r.remaining=r.outstanding=r.old;
        Object.assign(r,a.months.get(index));
        if(a.mismatch)r.old=r.returned=r.remaining=r.outstanding=r.received=r.net=null;
        r.basis=r.old;
        // Never choose a fractional-paisa rounding policy implicitly.
        r.charge=r.old===0n?0n:rateOK && r.old!=null && r.old%50n===0n &&
            !committee.interestRateHistory?.some(h=>h.rate!==2) ? r.old/50n:null;
        if(committee.duration && index>=period(committee.startedAt) && r.old!=null)
            r.charge=chargeFor(r.old,policy(committee,index).rate);
        r.due=r.assessment??null;
        return r;
    }
    function total(list){
        const r=sum(list.flatMap(a=>[...a.months.values()]));
        r.returned=list.reduce((v,a)=>v+a.repaid,0n);
        r.outstanding=r.issued-r.returned;
        r.received=r.received==null?null:r.paid+r.interest+r.fine;
        return {paid:r.paid,interest:r.interest,fine:r.fine,received:r.received,expense:r.expense,
            issued:r.issued,returned:r.returned,outstanding:r.outstanding};
    }
    const committeeTotals=total(rows);
    const dashboard={committee:committeeTotals,rate:rateOK?2:null,
        warning:uncertain || rows.some(a=>a.mismatch)};
    if(!dashboard.warning && committee.openingCash!=null && committee.liabilities!=null){
        const t=committeeTotals;
        t.opening=cents(committee.openingCash);
        t.liabilities=cents(committee.liabilities);
        t.capital=t.received-t.expense;
        t.balance=t.opening+t.capital-t.outstanding-t.liabilities;
        if(t.opening===0n && t.liabilities===0n)t.deductions=t.outstanding+t.expense;
    }
    if(user.role==='Member'){
        const a=account(user._id);
        const m=dashboard.member=total([a]);
        m.count=a.count;
        const terms=a.person?.financialTerms||{};
        const scheduled=terms.year && terms.month && terms.dueAt;
        const current=at(a,scheduled?terms.year*12+terms.month-1:period(now));
        m.basis=current.basis;
        m.charge=current.charge;
        m.installment=cents(terms.installment??user.monthlyInstallment);
        if(terms.interestShare!=null && terms.fineShare!=null){
            m.interestShare=cents(terms.interestShare);
            m.fineShare=cents(terms.fineShare);
            m.expenseShare=m.expense;
            m.personal=m.paid+m.interestShare+m.fineShare-m.expenseShare;
            m.totalAmount=memberSubtotal(m);
        }
        if(scheduled){
            m.nextMonth=terms.year+'-'+String(terms.month).padStart(2,'0');
            m.dueAt=terms.dueAt.toISOString();
            m.status=now>terms.dueAt?'Overdue':'Upcoming';
            if(terms.fineDue!=null){
                m.fineDue=cents(terms.fineDue);
                if(m.charge!=null)m.payable=m.installment+m.charge+m.fineDue;
            }
        }
        m.progress=m.issued?Number((m.returned*10000n+m.issued/2n)/m.issued)/100:0;
        m.left=m.issued?(10000-Math.round(m.progress*100))/100:0;
    }
    if(year){
        const annual=Array.from({length:12},(_,i)=>sum(rows.map(a=>at(a,year*12+i))));
        const totals=sum(annual);
        totals.old=annual[0].old;
        totals.outstanding=annual[11].outstanding;
        totals.remaining=null;
        const activity=annual.map((_,i)=>{
            const index=year*12+i;
            const entries=rows.map(a=>a.months.get(index)).filter(Boolean);
            return {posted:entries.length>0,loan:entries.some(r=>r.issued!==0n||r.returned!==0n||r.ambiguous),
                beforeStart:!!committee.startedAt && index<period(committee.startedAt)};
        });
        dashboard.report={annual,activity,totals,rates:annual.map((_,i)=>committee.duration?
            (year*12+i>=period(committee.startedAt)?policy(committee,year*12+i).rate:null):dashboard.rate)};
        if(month){
            const allowed=user.role==='Admin'||shared?rows:rows.filter(a=>a.id===String(user._id));
            dashboard.report.members=allowed.map(a=>{
                const index=year*12+month-1;
                const row={name:a.person?.name||'Former member',...at(a,index)};
                if(committee.duration && !row.status && a.person?.createdAt &&
                    index>=Math.max(period(committee.startedAt),period(a.person.createdAt)) && index<=period(now)){
                    row.status=index<period(now)?'Missed':'Unpaid';
                }
                return row;
            });
            dashboard.report.memberTotals=sum(dashboard.report.members);
            // Use the same effective repayment projection and visibility as member rows.
            if(!dashboard.warning){
                const visible=new Map(allowed.map(a=>[a.id,a.person?.name||'Former member']));
                const events=[];
                function add(item,date,kind,value){
                    const id=String(item.member);
                    if(!visible.has(id)||period(date)!==year*12+month-1)return;
                    events.push({name:visible.get(id),date:new Date(+date+19800000).toISOString().slice(0,10),
                        kind,amount:cents(value)});
                }
                for(const l of loans)add(l,l.issuedAt,'issued',l.principal);
                for(const t of transactions)if(t.type==='repayment')add(t,t.effectiveAt,'returned',t.amount);
                dashboard.report.loanEvents=events.sort((a,b)=>a.date.localeCompare(b.date));
            }
        }
    }
    return wire(dashboard);
}

export async function summary(req,res){
    const {year,month}=req.query;
    if((year!==undefined && !/^[1-9]\d{3}$/.test(year)) ||
       (month!==undefined && (!year || !/^([1-9]|1[0-2])$/.test(month))))
        return res.status(400).json({message:'Invalid period'});
    const filter={committee:req.user.selectedCommittee._id};
    const session=await mongoose.startSession();
    try{
        const result=await session.withTransaction(async()=>{
            const replay=!year&&!month&&!!req.get('X-Page-Cursor');
            const query=Committee.findById(filter.committee);
            if(replay)query.select('+financeEvents');
            const committee=await query.session(session).lean();
            const checkpoint=replay?{financeHead:committee.financeRevision??0,financeEvents:committee.financeEvents||[]}:{};
            delete committee.financeEvents;
            const people=await User.find({...filter,role:'Member'},'name createdAt active').session(session).lean();
            if(req.user.role==='Member'){
                const self=await User.findOne({...filter,_id:req.user._id,active:true,role:'Member'},'name createdAt monthlyInstallment +financialTerms').session(session).lean();
                if(!self)throw new RangeError('Member unavailable');
                const index=people.findIndex(p=>String(p._id)===String(self._id));
                people[index]={...self,active:true};
            }
            const deposits=await Deposit.find(filter,'-note').session(session).lean();
            const loans=await Loan.find(filter,'-note').session(session).lean();
            const interest=await Interest.find(filter,'-note').session(session).lean();
            const transactions=await Transaction.find({...filter,type:{$in:['repayment','adjustment']}},'-description').session(session).lean();
            await projectDeposits(deposits,session,{effective:true,transactions});
            const expenses=await Expense.find(filter).session(session).lean();
            await projectExpenses(expenses,session);
            const records={committee,people,deposits,loans,interest,transactions,expenses};
            const now=new Date();
            const shared=req.query.report==='committee' && !!month;
            const dashboard=calculate(records,req.user,Number(year),Number(month),now,shared);
            if(!year&&!dashboard.warning)dashboard.monthlyCollection=dailyCollection(records,now,true);
            if(shared && req.user.role!=='Admin')delete dashboard.report.loanEvents;
            if(!year)dashboard.expenses=expenses.map(({date,category,purpose,amount})=>({date,category,purpose,amount}));
            if(req.user.role==='Admin' && !year && !month && !dashboard.warning)
                dashboard.daily=dailyCollection(records,now);
            if(committee.duration){
                const state=await snapshot(committee,session,now);
                const applied=policy(committee,Math.max(state.life.start,state.life.p));
                dashboard.upcoming=state.life.upcoming;
                dashboard.beforeStart=state.life.beforeStart;
                dashboard.rate=applied.rate;
                dashboard.mature=state.life.mature;
                dashboard.year=state.life.year;
                dashboard.period=state.life.p;
                if(dashboard.committee.balance!==decimal(state.cash))throw new RangeError('Cash mismatch');
                if(dashboard.report?.members && !state.life.upcoming && !state.life.mature && Number(year)*12+Number(month)-1===state.life.p){
                    const allowed=people.filter(u=>shared || !dashboard.member || String(u._id)===String(req.user._id));
                    let total=0n,known=true;
                    for(const [i,row] of dashboard.report.members.entries()){
                        if(row.status==='Unpaid' && allowed[i]){
                            const r=memberOf(state,String(allowed[i]._id));
                            if(r.user.active){
                                const {bill}=await accountView(state,r);
                                row.due=bill.minimum;
                                row.fine=bill.fine;
                                row.paid=bill.installment;
                            }
                        }
                        if(row.due==null)known=false;
                        else total+=cents(row.due);
                    }
                    const totals=dashboard.report.memberTotals;
                    for(const k of ['paid','fine'])totals[k]=decimal(dashboard.report.members.reduce((s,r)=>s+cents(r[k]),0n));
                    totals.due=known?decimal(total):null;
                }
                if(req.query.report==='distribution')dashboard.distribution=distribution(state);
                if(dashboard.member){
                    const view=await accountView(state,memberOf(state,String(req.user._id)));
                    dashboard.member={...view.personal,interest:dashboard.member.interest,fine:dashboard.member.fine};
                }
            }
            const s=dashboard.member||dashboard.committee;
            const own=deposits.filter(d=>!dashboard.member || String(d.member)===String(req.user._id));
            const field=k=>Number(decimal(own.reduce((n,d)=>n+cents(d[k]),0n)));
            return {...checkpoint,dashboard,summary:{installment:Number(s.paid),interest:s.interest==null?null:Number(s.interest),currentLoan:Number(s.outstanding),
                totalLoan:Number(s.issued),collectedLoan:Number(s.returned),depositLoan:field('loan'),received:field('received'),
                back:field('back'),committeeBalance:dashboard.committee.balance==null?
                    (deposits.length||interest.length||loans.length?null:0):Number(dashboard.committee.balance)}};
        },{readConcern:{level:'snapshot'}});
        res.set('X-Financial-As-Of',new Date().toISOString());
        res.json(result);
    }catch(e){
        if(e instanceof RangeError || e.financialStatus)return res.status(409).json({message:e.financialStatus?e.message:'Financial records need reconciliation'});
        throw e;
    }finally{await session.endSession()}
}
