import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate} from '../controllers/finance.js';
import {balances,equalShares,lifecycle,period,settlement} from '../controllers/accounting.js';
import {revise} from '../controllers/correctionProjection.js';
import {accountView,verifySettlementTrail} from '../controllers/ledger.js';
import {Assessment} from '../models/index.js';

const start=new Date('2025-12-01'), paidAt=new Date('2026-01-31T18:29:59Z');
const committee={duration:1,startedAt:start,openingCash:0,liabilities:0,dueDay:10,
    policies:[{from:period(start),rate:2}]};
const people=['a','b','c'].map(_id=>({_id,active:true,monthlyInstallment:100}));
function fixture(){
    const loans=[{_id:'old',member:'a',principal:50.25,repaid:50.25,issuedAt:start,approvalId:'1'},
        {_id:'new',member:'a',principal:20,repaid:0,issuedAt:new Date('2026-03-01'),approvalId:'2'}];
    const deposits=people.map(({_id:member},i)=>({
        member,year:2025,month:12,paidAt:start,monthly:100,interest:0,fine:0,
        receipt:{id:'d'+i,previous:'0.00',repayment:'0.00',period:period(start)}
    }));
    deposits.push({member:'a',year:2026,month:1,paidAt,monthly:100,interest:1.01,fine:0.02,
        receipt:{id:'j',period:period(paidAt),loanId:'old',repayment:'50.25',principal:'50.25',
            installment:'100.00',charge:'1.01',previous:'0.00',fine:'0.02',total:'151.28'}});
    for(const d of deposits){
        const first=d.year===2025;
        Object.assign(d,{committee:'group',paymentStatus:'Paid',assessedTotal:first?100:101.03});
        Object.assign(d.receipt,{committee:'group',member:d.member,paidAt:d.paidAt.toISOString(),
            minimum:first?'100.00':'101.03',remaining:'0.00'});
        if(first)Object.assign(d.receipt,{installment:'100.00',charge:'0.00',fine:'0.00',principal:'0.00',total:'100.00'});
    }
    const transactions=[{member:'a',resourceId:'old',type:'repayment',amount:50.25,effectiveAt:paidAt}];
    const expenses=[{date:'2026-01-10',amount:'1.00',shares:equalShares(100n,['c','b','a'])}];
    return {committee,people,deposits,loans,expenses,transactions,interest:[]};
}
const report=f=>calculate(f,{role:'Admin'},2026,1,new Date('2026-03-10'));
test('exit preserves capital and historical expenses, including one-paisa future profits',()=>{
    const f=fixture(),members=people.map(u=>({...u,active:u._id!=='a'}));
    const paid=f.deposits.slice(0,3);
    assert.equal(balances(members,paid,[],f.expenses).rows.get('a').personal,9966n);
    for(const k of ['interest','fine']){
        assert.equal(balances(members,[{...paid[0],[k]:0.01}],[]).rows.get('a').personal,10001n);
    }
});
test('Owner example: cumulative installment weights include inactive contributors only by capital',()=>{
    const members=[...people,{_id:'d',active:true}];
    const deposits=[['a',5000],['a',7000],['b',3000],['c',6000]].map(([member,monthly],i)=>({
        member,monthly,interest:i===3?700:0,fine:i===3?350:0,receipt:{}
    }));
    const before=structuredClone(deposits);
    for(const inactive of ['b','a','abc','d','']){
        const roster=members.map(u=>({...u,active:!inactive.includes(u._id)}));
        const {rows,cash}=balances(roster,deposits,[]);
        assert.equal(cash,2205000n);
        assert.deepEqual([...rows.values()].map(r=>[r.interestShare,r.fineShare,r.personal]),[
            [40000n,20000n,1260000n],[10000n,5000n,315000n],[20000n,10000n,630000n],[0n,0n,0n]
        ]);
    }
    assert.deepEqual(deposits,before);
    assert.throws(()=>balances(members,[{...deposits[3],monthly:0}],[]),/weights/);
});
test('unequal paise, ties and roster order conserve each pool independently',()=>{
    for(const order of [people,[...people].reverse()]){
        const roster=order.map(u=>({...u,active:u._id!=='a'}));
        const deposits=roster.map(({_id:member})=>({member,monthly:member==='c'?0.02:0.01,
            interest:member==='c'?0.02:0,fine:member==='c'?0.03:0,receipt:{}}));
        const {rows}=balances(roster,deposits,[]);
        assert.deepEqual(['a','b','c'].map(id=>[rows.get(id).interestShare,rows.get(id).fineShare]),
            [[1n,1n],[0n,1n],[1n,1n]]);
    }
});
test('fixed term blocks settlement until the exact IST anniversary',()=>{
    for(const duration of [1,2,3]){
        const c={...committee,duration,startedAt:new Date('2023-03-31T18:30:00Z')};
        const end=Date.UTC(2023+duration,2,31,18,30);
        assert.equal(lifecycle(c,new Date(end-1)).mature,false);
        assert.equal(lifecycle(c,new Date(end)).mature,true);
    }
});
function trail(){
    const f=fixture();
    for(const d of f.deposits){
        d._id=d.receipt.id;
        f.transactions.push({type:'deposit',resourceId:d._id,member:d.member,amount:d.receipt.minimum,effectiveAt:d.paidAt});
    }
    for(const l of f.loans)f.transactions.push({type:'loan',resourceId:l._id,member:l.member,amount:l.principal,effectiveAt:l.issuedAt});
    f.expenses[0]._id='cost';
    f.transactions.push({type:'expense',resourceId:'cost',amount:1,effectiveAt:new Date('2026-01-09T18:30Z')});
    return f;
}
test('two different loan issues cannot reuse one approval',()=>{
    const f=trail();
    f.loans[1].approvalId=f.loans[0].approvalId;
    assert.throws(()=>verifySettlementTrail(f,f.transactions),/reconciliation/);
});
test('settlement compares original mirrors and preserves effective corrections',()=>{
    const f=trail(),d=f.deposits.at(-1);
    const before=structuredClone(f.transactions);
    d.originalReceipt=d.receipt;
    d.receipt=revise(d.receipt,'FINE','0.05');
    d.fine=d.receipt.fine;
    d.assessedTotal=d.receipt.minimum;
    Object.assign(f.expenses[0],{originalAmount:'1.00',amount:'1.03',shares:equalShares(103n,['a','b','c'])});
    verifySettlementTrail(f,f.transactions);
    assert.deepEqual(f.transactions,before);
});
test('matching audit and repayment still require the actual loan and borrower',()=>{
    const f=trail();
    f.deposits.at(-1).receipt.loanId='missing';
    f.transactions[0].resourceId='missing';
    assert.throws(()=>verifySettlementTrail(f,f.transactions),/reconciliation/);
});
for(const reason of ['other borrower','later issue'])test('matching wrong loan IDs with balanced totals: '+reason,()=>{
    const f=trail(),[old,target]=f.loans;
    const issue=f.transactions.find(t=>t.type==='loan' && t.resourceId===target._id);
    // Keep all totals and issue mirrors consistent so only ownership or chronology fails.
    old.repaid=0;
    target.repaid=50.25;
    target.principal=issue.amount=60;
    if(reason==='other borrower'){
        target.member=issue.member='b';
        target.issuedAt=issue.effectiveAt=start;
    }
    f.deposits.at(-1).receipt.loanId=target._id;
    f.transactions[0].resourceId=target._id;
    assert.throws(()=>verifySettlementTrail(f,f.transactions),/reconciliation/);
    assert.throws(()=>report(f),/reconciliation/);
});
test('principal adjustment reconciles effective debt without replacing the original audit',()=>{
    const f=trail(),d=f.deposits.at(-1);
    f.loans.pop();
    f.transactions=f.transactions.filter(t=>t.resourceId!=='new');
    d.originalReceipt=d.receipt;
    d.receipt=revise(d.receipt,'PRINCIPAL_REPAYMENT','50.24');
    assert.throws(()=>verifySettlementTrail(f,f.transactions),/reconciliation/);
    f.loans[0].repaid=50.24;
    verifySettlementTrail(f,f.transactions);
    assert.equal(f.transactions[0].amount,50.25);
});
for(const type of ['deposit','loan','repayment','expense'])test(type+' requires one matching original transaction',()=>{
    const f=trail(),t=f.transactions.find(t=>t.type===type);
    verifySettlementTrail(f,f.transactions);
    for(const list of [f.transactions.filter(x=>x!==t),[...f.transactions,t],
        f.transactions.map(x=>x===t?{...t,amount:'0.01'}:x)]){
        assert.throws(()=>verifySettlementTrail(f,list),/reconciliation/);
    }
});
test('December opening, half-paisa charge, full repayment, empty month and new issue',()=>{
    const f=fixture(),d=report(f),[jan,feb,mar]=d.report.annual;
    assert.deepEqual([jan.old,jan.charge,jan.returned,jan.outstanding,feb.old,mar.issued,mar.outstanding],
        ['50.25','1.01','50.25','0.00','0.00','20.00','20.00']);
    assert.equal(d.report.memberTotals.net,'150.28');
    assert.equal(d.committee.balance,'380.03');
    const {cash,rows}=balances(people,f.deposits,f.loans,f.expenses);
    assert.deepEqual([...rows.values()].map(r=>r.personal),[20018n,9993n,9992n]);
    assert.equal([...rows.values()].reduce((s,r)=>s+r.personal-r.principal,0n),cash);
    assert.equal(cash,38003n);
});
test('effective fine replaces original once and leaves source intact',()=>{
    const f=fixture(),d=f.deposits.at(-1),original=d.receipt;
    d.receipt=revise(original,'FINE','0.05');
    d.fine=d.receipt.fine;
    d.assessedTotal=d.receipt.minimum;
    assert.equal(report(f).committee.balance,'380.06');
    assert.equal(report(f).report.annual[0].received,'151.31');
    assert.equal(original.total,'151.28');
});
for(const [name,alter] of Object.entries({
    'one paisa shifted between components':f=>{f.deposits[3].interest=1;f.deposits[3].fine=0.03},
    'missing repayment':f=>f.transactions.pop(),
    'wrong loan':f=>f.transactions[0].resourceId='new',
    'wrong IST month':f=>f.transactions[0].effectiveAt=new Date(+paidAt+1000),
    'split duplicate':f=>{f.transactions[0].amount=25;f.transactions.push({...f.transactions[0],amount:25.25})},
    'shifted loan balances':f=>{f.loans[0].repaid=50;f.loans[1].repaid=0.25},
    'duplicate deposit':f=>f.deposits.push({...f.deposits[0]})
}))test('reject '+name+' despite matching repayment totals',()=>{
    const f=fixture();
    alter(f);
    assert.throws(()=>report(f),/reconcil/);
});
test('maturity offsets outstanding principal and unpaid months only',async t=>{
    const f=fixture(),now=new Date('2026-12-01');
    const stored=[{period:period(paidAt),basis:'50.25',rate:2,amount:'1.01',paidBy:'j'}];
    t.mock.method(Assessment,'find',()=>({sort(){return this},session(){return this},lean:async()=>stored}));
    const state={...f,...balances(people,f.deposits,f.loans,f.expenses),requests:[],now,c:committee,life:lifecycle(committee,now)};
    const {personal}=await accountView(state,state.rows.get('a'));
    // April through November, 8 * 40 paise, excluding paid January.
    assert.deepEqual(personal.settlement,{balance:'200.18',obligations:'23.20',offset:'23.20',
        shortfall:'0.00',payout:'176.98',status:'awaiting payout review'});
    stored.push({...stored[0]});
    await assert.rejects(accountView(state,state.rows.get('a')),/Duplicate assessment mapping/);
});
test('unknown opening blocks lifecycle, legacy opening and liability remain reportable',()=>{
    const f=fixture();
    f.committee={openingCash:30,liabilities:10,monthlyInterestRate:2};
    assert.equal(report(f).committee.balance,'400.03');
    assert.equal(report(f).committee.deductions,undefined);
    assert.throws(()=>lifecycle({...committee,openingCash:1},paidAt),/reconciliation/);
    assert.throws(()=>lifecycle({...committee,liabilities:1},paidAt),/reconciliation/);
});
test('maturity conserves every paisa without closing shortfall or paying surplus',()=>{
    assert.ok(lifecycle(committee,new Date('2026-12-01')).mature);
    for(const [n,status,shortfall,payout] of [[99n,'pending','0.01','0.00'],[101n,'awaiting payout review','0.00','0.01']]){
        const s=settlement(n,100n);
        assert.deepEqual([s.status,s.shortfall,s.payout],[status,shortfall,payout]);
    }
});
