import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculate,cents,decimal} from '../controllers/finance.js';

const user={_id:'a',role:'Member',monthlyInstallment:100};
function fixture(){
    return {
        committee:{monthlyInterestRate:2,openingCash:500,liabilities:40},
        people:[{_id:'a',name:'A',financialTerms:{year:2026,month:1,dueAt:new Date('2026-01-12T10:00Z'),
            fineDue:0,interestShare:1.2,fineShare:0.3}}],
        deposits:[{member:'a',year:2026,month:1,monthly:100,interest:2,fine:1,assessedTotal:103,
            paymentStatus:'Paid',paidAt:new Date('2026-01-12')}],
        interest:[],
        loans:[{member:'a',issuedAt:new Date('2025-12-31'),principal:100,repaid:30},
               {member:'a',issuedAt:new Date('2026-01-02'),principal:50,repaid:0}],
        transactions:[{member:'a',effectiveAt:new Date('2026-01-15'),type:'repayment',amount:30}]
    };
}
const run=f=>calculate(f,user,2026,1,new Date('2026-01-10'));
test('paise round trips and invalid precision fails closed',()=>{
    for(const v of ['0.01','0.10','999999999999.99'])assert.equal(decimal(cents(v)),v);
    for(const v of [-1,1.001,Infinity,NaN,null,[],{},''])assert.throws(()=>cents(v));
    assert.equal(decimal(cents(0.1)+cents(0.2)),'0.30');
});
test('opening cash and liability, repayment once, annual flows vs closing stock',()=>{
    const {committee:t,report:r}=run(fixture());
    assert.equal(t.received,'103.00');
    assert.equal(t.balance,'443.00');
    assert.equal(r.annual[0].received,'133.00');
    assert.equal(r.annual[0].net,'83.00');
    assert.equal(r.annual[0].remaining,'70.00');
    assert.equal(r.annual[1].old,'120.00');
    assert.equal(r.totals.outstanding,'120.00');
    assert.equal(r.memberTotals.due,'103.00');
    assert.equal(r.members[0].date,'2026-01-12');
});
test('same-month exclusion, explicit shares, no late fine and overdue',()=>{
    const f=fixture();
    const {member:m,report:r}=run(f);
    assert.equal(m.charge,'2.00');
    assert.equal(m.payable,'102.00');
    assert.equal(m.personal,'101.50');
    assert.equal(m.status,'Upcoming');
    assert.equal(r.annual[1].charge,'2.40');
    f.people[0].financialTerms.fineDue=5;
    const overdue=calculate(f,user,2026,1,new Date('2026-01-13')).member;
    assert.equal(overdue.status,'Overdue');
    assert.equal(overdue.payable,'107.00');
});
test('unknown terms, ambiguous cash, unmatched loan, fractional paise',()=>{
    const f=fixture();
    delete f.people[0].financialTerms;
    f.deposits[0].loan=10;
    f.loans[0].principal=100.01;
    const d=run(f);
    assert.equal(d.committee.balance,undefined);
    assert.equal(d.member.personal,undefined);
    assert.equal(d.member.payable,undefined);
    assert.equal(d.member.charge,null);
    assert.equal(d.report.totals.net,null);
    f.transactions=[];
    assert.equal(run(f).report.annual[0].outstanding,null);
});
test('zero principal and no inferred historical inputs',()=>{
    const f=fixture();
    f.transactions=[];f.loans=[];
    delete f.committee.openingCash;
    const d=run(f);
    assert.equal(d.member.progress,0);
    assert.equal(d.member.outstanding,'0.00');
    assert.equal(d.committee.balance,undefined);
});
