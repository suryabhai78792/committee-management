import {browser} from './m29Devices.mjs';
import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';

export async function run(ctx){
 const before=process.argv.includes('--before');
 const file=name=>resolve(process.argv[3],'..',name);
 await browser({...ctx,scenario:async device=>{
  for(const user of [ctx.a,ctx.b]) for(const mobile of [true,false]){
   const p=await device(user,mobile);
   const admin=user===ctx.a;
   const tag=user.user.role+(mobile?'390':'1280');
   const heads='[...document.querySelectorAll(".section-head")]';
   const titles=await p.evaluate(heads+'.map(x=>x.querySelector("b").textContent)');
   console.log(tag,titles.join(','));
   if(!before){
    assert.deepEqual(titles,[...(admin?[]:['Next Installment','Member Details','Member Loan Details']),'Committee Details','Committee Loan Details','Committee Balance']);
   }
   for(const state of ['expanded','collapsed']){
    const key=tag+state;
    const styles=await p.evaluate(`(()=>{
     const h=${heads}.find(x=>x.innerText.includes("Committee Balance"));
     return [h.parentElement,h,h.querySelector("svg"),h.querySelector("b"),h.querySelector("strong"),h.nextElementSibling].map(el=>{
      if(!el)return null;
      const s=getComputedStyle(el);
      return [s.backgroundColor,s.border,s.borderRadius,s.boxShadow,s.font,s.color,s.padding,s.margin,s.transition,s.animation,s.alignItems,s.gap,s.justifyContent,...(el.matches("button,svg,section")?[s.width,el.matches("section")?null:s.height]:[])];
     })
    })()`);
    const {cssContentSize}=await p.cmd('Page.getLayoutMetrics');
    const shot=await p.cmd('Page.captureScreenshot',{captureBeyondViewport:true,clip:{...cssContentSize,scale:1}});
    writeFileSync(file(key+(before?'before':'after')+'-full.png'),Buffer.from(shot.data,'base64'));
    if(before)writeFileSync(file(key+'.json'),JSON.stringify(styles));
    else assert.deepEqual(styles,JSON.parse(readFileSync(file(key+'.json'))));
    await p.evaluate(heads+'.find(x=>x.innerText.includes("Committee Balance")).click()');
    await p.wait('document.querySelectorAll(".card-content").length==='+ (titles.length-(state==='expanded'?1:0)),'independent toggle');
   }
   if(!before) await reports(p,admin);
  }
 }});
 if(!before){
    await safety(ctx);
    await browser({...ctx,scenario:async device=>{
        const p=await device(ctx.a);
        const key=[ctx.admin.id,'Admin',ctx.group.id].join(':');
        const item={path:'/deposits',body:{member:ctx.member.id,year:2025,month:12,monthly:9},id:randomUUID()};
        await p.network(true);
        await p.evaluate(`new Promise((resolve,reject)=>{
            const request=indexedDB.open("committee-payments",1);
            request.onsuccess=()=>{
                const tx=request.result.transaction('outbox','readwrite');
                tx.objectStore('outbox').put(${JSON.stringify(item)},${JSON.stringify(key)});
                tx.oncomplete=()=>resolve(true);
            }
        })`);
        await p.network(false);
        await p.wait('document.body.innerText.includes("Payment confirmed")','outbox recovery');
        await ctx.api(ctx.a,'operations/'+item.id);
        console.log('PASS IndexedDB pending replay on reconnect');
        await p.evaluate('document.querySelector(\'a[href="/deposit"]\').click()');
        await p.wait('document.body.innerText.includes("Add record")','register ready');
        await p.evaluate('[...document.querySelectorAll("button")].find(x=>x.textContent.includes("Add record")).click()');
        await p.wait('document.querySelector(".modal input")','new payment');
        await p.evaluate('document.querySelector(".modal input").select()');
        await p.cmd('Input.insertText',{text:'15.25'});
        await p.evaluate('document.querySelector(".modal form").requestSubmit()');
        await p.wait('document.querySelector("tbody")?.innerText.includes("15.25")','exact deposit');
        console.log('PASS register form submission, confirmed paise and cache');
    }});
 }
}
async function reports(p,admin){
 const click=async selector=>{
    const node='document.querySelector('+JSON.stringify(selector)+')';
    await p.wait(node,selector);
    await p.evaluate(node+'.click()');
 };
 if(!admin)assert.equal(await p.evaluate('document.querySelector("progress").value'),0);
 await click('a[href$="?report=finance"]');
 await p.wait('document.querySelectorAll("tbody tr").length===12','annual finance');
 await click('tbody a');
 await p.wait('document.querySelectorAll("tbody td").length===13','member detail');
 await click('main a');
 await p.wait('document.querySelectorAll("tbody tr").length===12','back');
 await click('main a');
 await p.wait('document.querySelector(".welcome")','dashboard');
 await click('a[href$="?report=loans"]');
 await p.wait('document.querySelectorAll("tbody tr").length===12','annual loans');
 await click('tbody tr:nth-child(2) a');
 await p.wait('document.querySelector(".section-head")?.innerText.includes("February")','loan summary');
 assert.equal(await p.evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
}
import {Loan,Transaction,User,Deposit,FinancialOperation} from '../models/index.js';
import {randomUUID} from 'node:crypto';
async function safety({api,a,b,c,group,member}){
 const base={member:member.id,year:2026,month:3};
 const op={...base,monthly:100.01,interest:1.23,fine:2.10,operationId:randomUUID()};
 await api(b,'deposits',op,403);
 await api({...c,scope:group.id},'summary',undefined,403);
 const [x,y]=await Promise.all([api(a,'deposits',op),api(a,'deposits',op)]);
 assert.equal(x.deposit._id,y.deposit._id);
 await api(a,'deposits',{...op,monthly:50},409);
 await api(a,'deposits',{...op,operationId:randomUUID()},409);
 await api(a,'operations/'+op.operationId);
 await api(c,'operations/'+op.operationId,undefined,404);
 await api(a,'deposits/'+x.deposit._id,undefined,409,'DELETE');
 assert.equal(await Transaction.countDocuments({type:'deposit'}),1);
 const create=Transaction.create;
 try{
    Transaction.create=async()=>{throw Error('Synthetic failure')};
    await api(a,'deposits',{...op,month:4,operationId:randomUUID()},500);
 }finally{Transaction.create=create}
 assert.equal(await Deposit.countDocuments({month:4}),0);
 assert.equal(await FinancialOperation.countDocuments(),1);
 console.log('PASS scoped replay, conflict, denial, rollback');
 const request={member:member.id,principal:100,operationId:randomUUID()};
 const loans=await Promise.all([api(a,'loans',request,201),api(a,'loans',request,201)]);
 assert.equal(loans[0].loan._id,loans[1].loan._id);
 const path='loans/'+loans[0].loan._id+'/repay';
 await Promise.all([api(a,path,{amount:20}),api(a,path,{amount:30})]);
 await api(a,path,{amount:51},400);
 await api(a,path,{amount:0.001},400);
 assert.equal((await Loan.findOne()).repaid,50);
 await User.create({name:'Private fixture',username:'extra',password:randomUUID(),role:'Member',committee:group.id});
 const report='summary?year=2026&month=3';
 const self=(await api(b,report)).dashboard;
 assert.equal(self.member.progress,50);
 assert.equal(self.report.members.length,1);
 assert.equal(self.report.memberTotals.received,'103.34');
 const admin=(await api(a,report)).dashboard;
 assert.equal(admin.report.members.length,2);
 assert.equal(admin.member,undefined);
 await User.updateOne({_id:member.id},{$set:{financialTerms:{
    year:2027,month:1,dueAt:new Date('2027-01-01'),fineDue:0,installment:100,interestShare:1,fineShare:2
 }}});
 const confirmed=(await api(b,'summary')).dashboard.member;
 assert.equal(confirmed.personal,'103.01');
 assert.equal(confirmed.payable,'101.00');
 assert.equal(confirmed.fineDue,'0.00');
 console.log('PASS concurrent repayment, exact amounts, private report');
}
