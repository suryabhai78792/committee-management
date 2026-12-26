import {Approval,Assessment,Committee,Deposit,Expense,Interest,Loan,Settlement,Transaction,User} from '../models/index.js';
import {cents,decimal} from './money.js';
import {original,projectDeposits} from './correctionLedger.js';
import {projectExpenses} from './correctionProjection.js';
import {ProfitEntry} from '../models/financialCorrection.js';
import {applyProfit} from './profitLedger.js';
import {requireRule,period,policy,interest,lifecycle,capitalBalances,eligibility,quote,settlement} from './accounting.js';

export async function snapshot(c,session,now=new Date()){
    const committee=c._id;
    const life=lifecycle(c,now);
    const people=await User.find({committee,role:'Member'},'name active monthlyInstallment').session(session).lean();
    const deposits=await Deposit.find({committee}).session(session).lean();
    await projectDeposits(deposits,session,{effective:true});
    const loans=await Loan.find({committee}).session(session).lean();
    const expenses=await Expense.find({committee}).session(session).lean();
    await projectExpenses(expenses,session);
    const state={...capitalBalances(people,deposits,loans,expenses),c,session,life,now,loans,deposits,expenses};
    await applyProfit(state);
    // Reject ambiguous original postings before quoting or moving more money.
    requireRule(!await Interest.exists({committee,amount:{$ne:0}}).session(session),'Historical interest requires reconciliation');
    verifySettlementTrail(state,await Transaction.find({committee}).session(session).lean());
    const requests=await Approval.find({committee,state:'open'}).session(session).lean();
    return {...state,requests};
}

export function memberOf(state,id){
    const r=typeof id==='string' && state.rows.get(id);
    requireRule(r,'Member unavailable',404);
    return r;
}

// Only V1.3 originations with a complete payment trail can generate assessments.
export async function ledger(state,r,persist=false){
    const {c,loans,deposits,life,session}=state;
    const filter={committee:c._id,member:r.id};
    const stored=await Assessment.find(filter).sort({period:1}).session(session).lean();
    const items=new Map(stored.map(a=>[a.period,a]));
    requireRule(items.size===stored.length,'Duplicate assessment mapping');
    const own=deposits.filter(d=>String(d.member)===r.id);
    const finalPeriod=own.some(d=>d.receipt.period===life.end) || items.has(life.end)?life.end:life.end-1;
    const last=Math.min(life.p,finalPeriod);
    const additions=[];
    for(const loan of loans.filter(l=>String(l.member)===r.id)){
        const payments=own.filter(d=>d.receipt.loanId===String(loan._id));
        let open=cents(loan.principal);
        for(let p=period(loan.issuedAt);p<=last && open;p++){
            if(p>period(loan.issuedAt)){
                const a=items.get(p);
                const rate=policy(c,p).rate;
                const amount=decimal(interest(open,rate));
                if(a)requireRule(a.basis===decimal(open) && a.rate===rate && a.amount===amount,'Assessment mismatch');
                else{
                    requireRule(!own.some(d=>d.receipt.period>=p),'Missing historical assessment');
                    const row={...filter,_id:[c._id,r.id,p].join(':'),period:p,basis:decimal(open),rate,amount};
                    items.set(p,row);
                    additions.push(row);
                }
            }
            for(const d of payments)if(d.receipt.period===p)open-=cents(d.receipt.repayment);
        }
        requireRule(open===cents(loan.principal)-cents(loan.repaid),'Incomplete principal history');
    }
    if(persist && additions.length)await Assessment.insertMany(additions,{session,ordered:true});
    return [...items.values()].sort((a,b)=>a.period-b.period);
}

export function voting(state,r,request){
    const electorate=[...state.rows.values()].filter(m=>m.user.active && m.id!==r.id).map(m=>m.id).sort();
    const valid=request && request.version===state.c.electorateVersion &&
        JSON.stringify(request.electorate)===JSON.stringify(electorate);
    const votes=valid?new Set(request.votes.filter(id=>electorate.includes(id))):new Set();
    const required=Math.ceil(electorate.length/2);
    return {electorate,required,votes,valid:Boolean(valid),approved:!!valid && required>0 && votes.size>=required};
}

export function details(state,r){
    const {life,cash,deposits,requests}=state;
    const own=deposits.filter(d=>String(d.member)===r.id);
    const paid=own.find(d=>d.receipt.period===life.p);
    const limits=eligibility(r,life,cash,paid && cents(paid.receipt.repayment)>0n && !r.principal);
    const request=requests.find(a=>String(a.member)===r.id);
    const v=voting(state,r,request);
    return {...limits,year:life.year,paid:!!paid,voters:v.electorate.length,required:v.required,
        request:request && {id:String(request._id),amount:request.amount,votes:v.votes.size,valid:v.valid,
            ready:v.approved && cents(request.amount)<=cents(limits.eligible)}};
}

// Display projection only. Never replace the ledger balance or settlement basis.
export function memberSubtotal(r){
    const gross=r.paid+r.interestShare+r.fineShare;
    return gross-r.expenseShare===r.personal?gross:null;
}

export async function accountView(state,r){
    const {c,life,now}=state;
    const bills=await ledger(state,r);
    const info=details(state,r);
    const bill=life.mature||life.upcoming?null:quote(c,r,now,bills);
    const progress=r.issued?Number((r.returned*10000n+r.issued/2n)/r.issued)/100:0;
    const subtotal=memberSubtotal(r);
    const personal={totalAmount:subtotal===null?null:decimal(subtotal),paid:decimal(r.paid),count:r.count,profitHistory:r.profitHistory,interestShare:decimal(r.interestShare),fineShare:decimal(r.fineShare),
        expenseShare:decimal(r.expenseShare),personal:decimal(r.personal),issued:decimal(r.issued),returned:decimal(r.returned),outstanding:decimal(r.principal),
        progress,left:r.issued?Math.round((100-progress)*100)/100:0};
    let display=life.upcoming?quote(c,r,c.startedAt,bills):bill;
    if(bill && info.paid){
        const p=life.p+1;
        const next=new Date(Date.UTC(Math.floor(p/12),p%12,1));
        display=lifecycle(c,next).mature?null:quote(c,r,next,
            await ledger({...state,life:lifecycle(c,next),now:next},r));
    }
    if(display){
        const bill=display;
        Object.assign(personal,{
            nextInstallment:{
                month:bill.month,
                installment:bill.installment,
                basis:bill.basis,
                rate:bill.rate,
                charge:bill.charge,
                arrears:bill.arrears,
                previous:bill.previous,
                daily:bill.daily,
                late:bill.late,
                fine:bill.fine,
                minimum:bill.minimum
            },
            basis:bill.basis,charge:bill.charge,installment:bill.installment,
            fineDue:bill.fine,previous:bill.previous,nextMonth:bill.month,
            dueAt:bill.month+'-'+String(c.dueDay).padStart(2,'0')+'T23:59:59+05:30',
            payable:bill.minimum,status:info.paid?'Paid':bill.late?'Overdue':'Upcoming'});
    }else if(bill){
        Object.assign(personal,{nextInstallment:null,status:'Paid',payable:'0.00'});
    }else{
        personal.status='Matured';
        personal.settlement=settlement(r.personal,r.principal+bills.filter(a=>!a.paidBy).reduce((s,a)=>s+cents(a.amount),0n));
    }
    return {info,bill,personal,upcoming:life.upcoming,rate:display?.rate};
}

export async function overview(req,res){
    const session=await Committee.startSession();
    try{
        const result=await session.withTransaction(async()=>{
            const c=await Committee.findById(req.user.selectedCommittee._id).session(session).lean();
            const state=await snapshot(c,session);
            if(req.user.role==='Admin'){
                const r=memberOf(state,req.query.member);
                return accountView(state,r);
            }
            const id=String(req.user._id);
            const notices=[];
            for(const a of state.requests){
                const r=memberOf(state,String(a.member));
                const v=voting(state,r,a);
                if(v.valid && !v.approved && v.electorate.includes(id) && !state.life.mature)
                    notices.push({id:a._id,name:r.user.name,amount:a.amount,required:v.required,votes:v.votes.size,voted:v.votes.has(id),
                        kind:'vote',source:'P01',product:'P01',committee:c._id,target:id,priority:1,action:'loans/vote',
                        createdAt:a.createdAt,updatedAt:a.updatedAt,end:null,state:a.state,revision:1+v.votes.size,
                        readAt:null,dismissedAt:null,audit:{electorateVersion:a.version,request:a._id}});
            }
            return {notices};
        },{readConcern:{level:'snapshot'}});
        res.json(result);
    }catch(e){
        if(e.financialStatus)return res.status(e.financialStatus).json({message:e.message});
        if(e instanceof RangeError)return res.status(409).json({message:'Financial data needs review'});
        throw e;
    }
    finally{await session.endSession()}
}

// Compare immutable transactions to their original sources. ledger() separately
// reconstructs the effective principal after applied adjustments.
export function verifySettlementTrail({deposits,loans,expenses},transactions){
    const expected=new Map(),periods=new Set(),ids=new Set();
    const check=ok=>requireRule(ok,'Settlement history requires reconciliation');
    const key=(type,id,member,date)=>[type,id,member,+date].join(':');
    function expect(type,id,member,date,amount){
        const k=key(type,id,member,date);
        check(id && Number.isFinite(+date) && !expected.has(k));
        expected.set(k,cents(amount));
    }
    const byLoan=new Map(loans.map(l=>[String(l._id),{loan:l,paid:0n}]));
    check(byLoan.size===loans.length && new Set(loans.map(l=>String(l.approvalId))).size===loans.length);
    for(const l of loans)expect('loan',l._id,l.member,l.issuedAt,l.principal);
    for(const d of deposits){
        const view=original(d),r=d.originalReceipt||view;
        const month=d.member+':'+view.period;
        check(!periods.has(month) && !ids.has(r.id));
        periods.add(month);
        ids.add(r.id);
        expect('deposit',d._id,d.member,d.paidAt,r.minimum);
        if(cents(r.repayment) || cents(view.repayment)){
            const link=byLoan.get(String(r.loanId));
            check(link && view.loanId===r.loanId && String(link.loan.member)===String(d.member) &&
                link.loan.issuedAt<=d.paidAt);
            link.paid+=cents(view.repayment);
        }
        if(cents(r.repayment))expect('repayment',r.loanId,d.member,d.paidAt,r.repayment);
    }
    for(const {loan,paid} of byLoan.values())check(paid===cents(loan.repaid));
    for(const e of expenses)expect('expense',e._id,null,new Date(e.date+'T00:00:00+05:30'),e.originalAmount??e.amount);
    for(const t of transactions){
        const k=key(t.type,t.resourceId,t.member,t.effectiveAt);
        check(expected.get(k)===cents(t.amount));
        expected.delete(k);
    }
    check(!expected.size);
}

export async function settle(state,actor){
    requireRule(state.life.mature,'Committee has not matured');
    const filter={committee:state.c._id};
    if(state.adjustments.length){
        requireRule(!await Settlement.exists(filter).session(state.session),'Settlement history requires reconciliation');
        await ProfitEntry.insertMany(state.adjustments.map(a=>({...a,actor})),{session:state.session,ordered:true});
    }
    const rows=[];
    for(const r of state.rows.values()){
        await ledger(state,r,true);
        const {personal}=await accountView(state,r);
        const _id=[state.c._id,r.id].join(':');
        const record=await Settlement.findOneAndUpdate({_id},{$setOnInsert:{
            committee:state.c._id,member:r.id,...personal.settlement
        }},{upsert:true,new:true,session:state.session});
        rows.push({name:r.user.name,...record.toObject()});
    }
    return {rows};
}
