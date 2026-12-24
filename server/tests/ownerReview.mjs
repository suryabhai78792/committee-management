import {browser} from './m29Devices.mjs';
import {Committee,User,Loan,Transaction} from '../models/index.js';
import {day,period} from '../controllers/accounting.js';
import mongoose from 'mongoose';
import {randomUUID} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {verifyCalculation} from './calculationReview.mjs';
import {checkDisplay} from './displayLock.mjs';

const cards={
    Admin:['Daily Collection','Committee Details','Committee Loan Details','Committee Balance'],
    Member:['Next Installment','Member Details','Member Loan Details','Committee Details','Committee Loan Details','Committee Balance']
};

export async function review(ctx){
 const output=resolve(process.argv[3],'..','cards');
 mkdirSync(output,{recursive:true});
 const {group,member,a,api}=ctx;
 const now=new Date(),p=period(now),start=p-4;
 await Committee.updateOne({_id:group.id},{$set:{duration:2,startedAt:new Date(Date.UTC(Math.floor(start/12),start%12,1)),dueDay:Math.max(5,Math.min(day(now)-3,28)),financeRevision:0,electorateVersion:0,openingCash:0,liabilities:0,policies:[{from:start,rate:2,daily:10}]}});
 await User.updateOne({_id:member.id},{$set:{monthlyInstallment:3500}});
 const others=[];
 for(const n of [12000,5000,2500])others.push(await User.create({name:'Synthetic '+n,username:'test'+n,committee:group.id,role:'Member',monthlyInstallment:n,password:randomUUID()}));
 async function loan(user,m,principal){
 const l=await Loan.create({committee:group.id,member:user.id,principal,issuedAt:new Date(Date.UTC(Math.floor(m/12),m%12,2)),approvalId:new mongoose.Types.ObjectId()});
 await Transaction.create({committee:group.id,member:user.id,resourceId:l._id,type:'loan',amount:principal,effectiveAt:l.issuedAt});
 }
 await loan(member,p-3,15000);
 await loan(others[2],p,6000);

 async function deposit(user){
 const q=(await api(a,'loans/overview?member='+user.id)).bill;
 await api(a,'deposits',{operationId:randomUUID(),member:q.member,principal:q.principal,period:q.period,day:q.day,minimum:q.minimum,actual:Number(q.minimum)+(user===member?500:0)});
 }
 await deposit(others[0]);await deposit(others[1]);

 await browser({...ctx,scenario:async device=>{
    for(const role of ['Member','Admin']){
        const admin=role==='Admin';
        if(admin){
            await deposit(member);
            await api(a,'committee/expenses',{date:new Date(Date.now()+19800000).toISOString().slice(0,10),
                category:'Office',purpose:'Stationery',amount:'350.00',operationId:randomUUID()},201);
        }
        const page=await device(admin?a:ctx.b,true);
        await page.cmd('Emulation.setDeviceMetricsOverride',{width:390,height:1100,deviceScaleFactor:2,mobile:true});
        await page.wait('document.querySelector(".category [lang=hi]")','bilingual home');
        if(admin)await page.evaluate('document.querySelector(".daily button").click()');
        await page.wait('document.querySelectorAll(".category .card-content").length==='+cards[role].length,'all expanded');
        await page.evaluate('document.fonts.ready.then(()=>true)');
        await verifyCalculation(page,role+'-owner',[admin?'today':'arrears','deductions'],'both');
        for(const [index,title] of cards[role].entries()){
            const el='document.querySelectorAll(".category")['+index+']';
            await page.evaluate(el+'.scrollIntoView({behavior:"instant",block:"center"})');
            await page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
            const box=await page.evaluate(`(()=>{
                const c=${el},r=c.getBoundingClientRect();
                return {title:c.querySelector(".heading b").textContent,x:r.left,y:r.top+scrollY,
                    width:r.width,height:r.height,viewport:innerWidth,top:r.top,bottom:r.bottom,
                    fits:c.scrollWidth<=c.clientWidth};
            })()`);
            assert.equal(box.title,title);
            assert.ok(box.viewport===390 && box.top>112 && box.bottom<1028 && box.fits,JSON.stringify(box));
            const {data}=await page.cmd('Page.captureScreenshot',{format:'png',fromSurface:true,
                clip:{x:box.x-5,y:box.y-5,width:box.width+10,height:Math.ceil(box.height)+10,scale:1}});
            const number=String(index+(admin?1:5)).padStart(2,'0');
            const label=title.startsWith(role+' ')?title:role+' '+title;
            const name=number+'-'+label.replaceAll(' ','-')+'-Expanded.png';
            writeFileSync(resolve(output,name),Buffer.from(data,'base64'));
            console.log('PASS',name,box.width,box.height);
        }
        for(const mode of ['both','en']){
            if(mode==='en'){
                await page.evaluate('document.querySelector("[aria-label=Profile]").click()');
                await page.wait('document.querySelector(".drawer select[aria-label=Language]")','profile language');
                await page.evaluate(`(()=>{const select=document.querySelector('.drawer select[aria-label=Language]');
                    select.value='en';select.dispatchEvent(new Event('change',{bubbles:true}));
                    document.querySelector('.drawer button').click()})()`);
            }
            for(const width of [320,360,390,768,1280]){
                await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<700});
                await page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
                const view=await page.evaluate(`(()=>{
                    const cards=[...document.querySelectorAll('.category')];
                    return {titles:cards.map(c=>c.querySelector('.heading b').innerText),
                        mixed:cards.flatMap(c=>[...c.querySelectorAll('.card-content .dual')])
                          .filter(el=>el.innerText && /[a-z]/i.test(el.innerText) && !el.closest('summary,h1,h2,h3,h4,h5,h6,.arrears-title,button,nav')).map(el=>el.innerText),
                        hindi:cards.some(c=>/[ऀ-ॿ]/.test(c.innerText)),
                        fits:cards.every(c=>c.scrollWidth<=c.clientWidth+1),
                        details:document.querySelectorAll('a[href$="?report=finance"] .metric').length,
                        clock:document.querySelector('.local-clock b').innerText}
                })()`);
                assert.deepEqual(view.titles,cards[role]);
                assert.equal(view.hindi,mode==='both');
                if(mode==='both')assert.deepEqual(view.mixed,[]);
                assert.ok(view.fits && view.details===4);
                assert.match(view.clock,/^\d\d:\d\d:\d\d (AM|PM)$/);
                await checkDisplay(page,role+'-'+width+'-'+mode,mode);
                await verifyCalculation(page,role+'-'+width+'-'+mode,[admin?'today':'arrears','deductions'],mode,width===390);
            }
            console.log('PASS',role,mode,'all cards, five widths and print');
        }
        if(admin){
            await page.evaluate('scrollTo(0,500)');
            await page.wait('document.querySelector(".dash-panel").getBoundingClientRect().bottom<=document.querySelector(".topbar").getBoundingClientRect().bottom','panel scrolls away');
            await page.evaluate('scrollTo(0,0)');
            const other=await device(a,true);
            const second=await Committee.create({name:'Independent',admin:ctx.admin._id});
            await page.evaluate('window.dispatchEvent(new Event("committee:list"))');
            await page.wait('document.querySelector(".welcome select")','switcher');
            await page.evaluate(`(()=>{const el=document.querySelector('.welcome select');el.value='${second.id}';el.dispatchEvent(new Event('change',{bubbles:true}))})()`);
            await page.wait('document.querySelector(".welcome select")?.value==="'+second.id+'" && document.querySelector(".category")','authorized switch');
            assert.ok(await other.evaluate('document.querySelector(".welcome").innerText.includes("fixture")'));
            await api({...ctx.b,scope:second.id},'committee',undefined,403);
            console.log('PASS independent contexts and member isolation');
            await other.close();
        }
        await page.close();
    }
 }});
}
