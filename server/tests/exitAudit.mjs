import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {Committee,Deposit,Interest,Loan,Settlement,Transaction,User} from '../models/index.js';
import {period,day} from '../controllers/accounting.js';

export async function run({api,a,b,c,group,member,login}){
    const op=()=>({operationId:randomUUID()});
    const now=new Date(),p=period(now),id=group.id;
    const admin={...a,scope:id};
    const settle=()=>api(admin,'committee/settle',op());
    await api(admin,'committee/settle',op(),409);
    await api(admin,'committee',{name:'Changed',duration:3},400,'PUT');
    await api(a,'committees',{name:'Carry',duration:1,openingCash:1},400);
    for(const duration of [1,2,3]){
        const {committee}=await api(a,'committees',{name:'Separate '+duration,duration},201);
        const fresh=await Committee.findById(committee._id);
        assert.deepEqual([fresh.duration,fresh.openingCash,fresh.liabilities],[duration,0,0]);
        assert.equal((await api({...a,scope:fresh.id},'summary')).dashboard.committee.balance,'0.00');
        await api({...b,scope:fresh.id},'summary',undefined,403);
    }
    console.log('PASS legacy settlement blocked, duration and zero opening, separate committee scope');
    const start=new Date(+now-86400000);
    await Committee.updateOne({_id:id},{$set:{duration:1,startedAt:start,dueDay:Math.min(28,Math.max(5,day(now))),
        financeRevision:0,electorateVersion:0,openingCash:0,liabilities:0,policies:[{from:p-15,rate:2,daily:0}]}});
    await User.updateOne({_id:member.id},{$set:{monthlyInstallment:100.01}});
    const other=await User.create({name:'Fixture',username:'exitfixture',committee:id,role:'Member',
        monthlyInstallment:100,password:(await User.findById(member.id).select('+password')).password});
    const peer=await login(other);
    const {bill}=await api(admin,'loans/overview?member='+member.id);
    await api(admin,'deposits',{...op(),member:member.id,period:p,day:bill.day,principal:bill.principal,
        minimum:bill.minimum,actual:bill.minimum});
    const source=await Deposit.findOne({committee:id}).lean();
    const mirror=await Transaction.findOne({committee:id,type:'deposit'}).lean();
    assert.equal(String(mirror.resourceId),String(source._id));
    assert.equal(mirror.amount,100.01);
    assert.equal((await api(b,'summary')).dashboard.member.personal,'100.01');
    const scoped=(await api(peer,'summary?year='+Math.floor(p/12)+'&month='+(p%12+1))).dashboard;
    assert.equal(scoped.report.members.length,1);
    assert.equal(scoped.member.personal,'0.00');
    assert.equal((await api(peer,'members/'+member.id)).deposits.length,0);
    await api({...c,scope:id},'committee/settle',op(),403);
    await api(b,'committee/settle',op(),403);
    await api(admin,'committee/settle',op(),409);
    await api(admin,'members/'+member.id,undefined,409,'DELETE');
    assert.equal(await Settlement.countDocuments(),0);
    console.log('PASS member-private balance, role, tenant, no early settlement or deletion');
    const drift=process.argv.includes('--drift');
    const standalone=process.argv.includes('--standalone-interest');
    if(standalone){
        await Interest.create({committee:id,member:member.id,amount:0.01,year:source.year,month:source.month});
    }else if(!drift){
        await api(admin,'members/'+member.id,{active:false},200,'PUT');
        await api(b,'summary',undefined,401);
        await api(admin,'loans/request',{...op(),member:member.id,amount:1},403);
        assert.equal((await api(admin,'loans/overview?member='+member.id)).personal.personal,'100.01');
        await api(admin,'committee/settle',op(),409);
        assert.equal(await Settlement.countDocuments(),0);
    }else{
        await Transaction.create({committee:id,type:'repayment',member:member.id,amount:0.01,
            resourceId:source._id,effectiveAt:source.paidAt});
    }
    // Move only the disposable test committee across its fixed anniversary.
    const anniversary=new Date(now);
    anniversary.setUTCFullYear(now.getUTCFullYear()-1);
    await Committee.updateOne({_id:id},{$set:{startedAt:anniversary}});
    if(drift || standalone){
        const blocked=await api(admin,'committee/settle',op(),409);
        assert.equal(blocked.message,standalone?'Historical interest requires reconciliation':'Settlement history requires reconciliation');
        assert.equal(await Settlement.countDocuments(),0);
        console.log('PASS',standalone?'standalone interest':'unmatched repayment','blocks settlement without partial records');
        return;
    }
    const first=await settle(),again=await settle();
    for(const result of [first,again]){
        const row=result.rows.find(r=>r.member===member.id);
        assert.deepEqual([row.balance,row.payout,row.status],['100.01','100.01','awaiting payout review']);
    }
    assert.equal(await Settlement.countDocuments({committee:id}),2);
    assert.equal(await Loan.countDocuments({committee:id}),0);
    assert.deepEqual(await Deposit.findOne({committee:id}).lean(),source);
    assert.deepEqual(await Transaction.find({committee:id}).lean(),[mirror]);
    console.log('PASS inactive capital preserved at maturity, replay once, no automatic payout or ledger mutation');
}
