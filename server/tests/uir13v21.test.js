import test from 'node:test';
import assert from 'node:assert/strict';
import {parseStart} from '../controllers/committeeDates.js';
import {collectionStart,period,lifecycle,quote,eligibility} from '../controllers/accounting.js';
import {calculate} from '../controllers/finance.js';
import {paymentWindow,collectionStart as clientStart} from '../../client/src/utils/paymentWindow.js';
import {reportMonths} from '../../client/src/utils/reportMonths.js';

const now=new Date('2026-12-31T18:29:59Z');
const date=n=>new Date('2027-01-'+String(n).padStart(2,'0')+'T00:00:00+05:30');
for(const [due,first] of [[5,1],[10,5],[15,10],[20,15],[25,20]])test('IST slot '+due,()=>{
    const dateString='2027-01-'+String(due).padStart(2,'0');
    const start=parseStart(dateString,now);
    assert.equal(+start.startedAt,+date(due));
    assert.equal(parseStart(dateString,date(due+1)),null);
    assert.equal(collectionStart(due),first);
    assert.equal(clientStart(due),first);
    assert.equal(paymentWindow(date(due)),String(first).padStart(2,'0')+'..'+dateString.slice(-2)+'/01/2027');
    const c={...start,duration:1,liabilities:0,openingCash:0,policies:[{from:period(date(due)),daily:10,rate:2}]};
    const r={principal:0n,user:{active:true,monthlyInstallment:1000}};
    assert.ok(lifecycle(c,now).upcoming);
    assert.equal(lifecycle(c,date(1)).upcoming,false);
    assert.equal(eligibility(r,lifecycle(c,date(first)),100000n,false).eligible,'0.00');
    for(const day of [first,due,due+1]){
        const bill=quote(c,r,date(day),[]);
        assert.equal(bill.fine,day>due?'10.00':'0.00');
        assert.equal(bill.minimum,day>due?'1010.00':'1000.00');
    }
    assert.ok(lifecycle(c,new Date(dateString.replace('2027','2028')+'T00:00:00+05:30')).mature);
});
test('invalid and backdated starts',()=>{
    for(const s of [undefined,null,5,'2027-02-29','2027-13-05','2027-00-10','2027-01-5','2027-01-21','2026-12-25','2027-01-10Z'])
        assert.equal(parseStart(s,now),null);
});
test('posted months keep actual links, flows, loan carry, and expense shares',()=>{
    const records={committee:{openingCash:0,liabilities:0,startedAt:date(5)},people:[{_id:'x'}],deposits:[],
        loans:[{member:'x',principal:100,repaid:10,issuedAt:date(10)}],
        interest:[{member:'x',amount:5,year:2027,month:3}],
        expenses:[{date:'2027-05-10',shares:[Object.freeze({member:'x',amount:2})]}],
        transactions:[{member:'x',amount:10,type:'repayment',effectiveAt:new Date('2027-08-01')}]};
    const {report}=calculate(records,{role:'Admin'},2027,8,new Date('2027-08-12'));
    const original=JSON.stringify(report);
    assert.deepEqual(reportMonths(report,false).map(x=>x.calendarMonth),[1,3,5,8]);
    assert.deepEqual(reportMonths(report,true).map(x=>x.calendarMonth),[1,8]);
    assert.equal(report.totals.outstanding,'90.00');
    assert.equal(report.annual[7].old,'100.00');
    assert.equal(JSON.stringify(report),original);
});
