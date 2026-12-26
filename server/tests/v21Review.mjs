import assert from 'node:assert/strict';
import {browser} from './m29Devices.mjs';
import {mock} from 'node:test';
import {randomUUID} from 'node:crypto';
import {write} from '../controllers/financialWrites.js';
import {period} from '../controllers/accounting.js';
import {Committee,Deposit} from '../models/index.js';

export async function verify(ctx){
    const {app,api,a,b,c,fresh,origin,password,login}=ctx;
    const body=(day,year=2098)=>({name:'Future '+day,duration:1,startDate:year+'-01-'+String(day).padStart(2,'0')});
    const create=(user,day,status=201,year)=>api(user,'committees',body(day,year),status);
    await create(fresh,5,503);
    let limit=0;
    app.locals.committeeLimitProvider={resolve:async()=>limit};
    await create(fresh,5,409);
    limit=1;
    await create(b,5,403);
    await api(fresh,'committees',{...body(5),dueDay:10},400);
    await create(fresh,5,201,2099);
    await create(fresh,10,409);
    limit=8;
    await create(fresh,5,409);
    await create(fresh,5,409,2099);
    await create(c,5);
    const race=await Promise.all([1,2,3].map(()=>fetch(origin+'/api/committees',{
        method:'POST',headers:{authorization:'Bearer '+fresh.token,'content-type':'application/json'},body:JSON.stringify(body(10))})));
    assert.deepEqual(race.map(r=>r.status).sort(),[201,409,409]);
    for(const day of [15,20,25])await create(fresh,day);
    assert.equal((await create(fresh,25,409)).code,'COMMITTEE_LIMIT');
    const {committees,quota}=await api(fresh,'committees');
    assert.equal(quota.maximum,5);
    assert.deepEqual(committees.map(x=>x.dueDay),[25,20,15,10,5]);
    const scope=committees[0]._id,admin={...fresh,scope};
    await api({...a,scope},'summary',undefined,403);
    await api({...b,scope},'committee',undefined,403);
    const {member}=await ctx.provision(admin,{name:'Early',username:'early',password,monthlyInstallment:1000});
    const setup=await login({username:member.email,role:'Member'});
    const early=await api(setup,'auth/pin',{password,pin:'493681',confirm:'493681'});
    await api(early,'committee',{rate:1,daily:0},403,'PUT');
    const {dashboard}=await api(early,'summary');
    assert.equal(dashboard.member.status,'Upcoming');
    assert.equal(dashboard.member.nextMonth,'2098-01');
    assert.equal(dashboard.member.nextInstallment.fine,'0.00');
    assert.equal((await api(admin,'loans/overview?member='+member.id)).bill,null);
    for(const path of ['deposits','loans/request','assessments','committee/expenses'])
        await api(admin,path,{operationId:'upcoming-operation-'+path.length,member:member.id},409);
    console.log('PASS verified quota fixtures, atomic slots, authorization, upcoming member and dashboard');
    await browser({...ctx,scenario:async device=>{
        const p=await device(fresh,true);
        const sibling=await p.another();
        const click=(page,selector)=>page.evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
        const go=async(page,path,selector)=>{
            await page.evaluate('history.pushState(null,"",'+JSON.stringify(path)+');dispatchEvent(new PopStateEvent("popstate"));true');
            await page.wait('document.querySelector('+JSON.stringify(selector)+')',path);
        };
        const profile=async page=>{
            await page.evaluate('document.querySelector("button[aria-label=Profile]").click()');
            await page.wait('document.querySelector(".profile-committee")','profile');
            assert.equal(await page.evaluate('!!document.querySelector(".identity select,.universal-profile form")'),false);
            const name=await page.evaluate('document.querySelector(".profile-committee").textContent');
            await page.evaluate('[...document.querySelectorAll(".drawer-link")].find(b=>b.innerText.includes("Settings")).click()');
            await page.wait('document.querySelector("select[aria-label=Committee]")','settings switch');
            await page.evaluate('document.querySelector("select[aria-label=Committee]").closest("details").open=true');
            assert.equal(await page.evaluate('document.querySelector("select[aria-label=Committee]").selectedOptions[0].textContent'),name);
            return page.evaluate('document.querySelector("select[aria-label=Committee]").value');
        };
        assert.equal(await profile(p),scope);
        assert.equal(await profile(sibling),scope);
        const other=await device(await login({username:'fresh',role:'Admin'}),true);
        assert.equal(await profile(other),scope);
        await p.cmd('Page.bringToFront');
        await p.wait('!document.hidden','switching tab visible');
        await p.evaluate('(()=>{const s=document.querySelector("select[aria-label=Committee]");s.selectedIndex=2;s.dispatchEvent(new Event("change",{bubbles:true}))})()');
        await p.wait('document.querySelector("select[aria-label=Committee]")?.value==="'+committees[1]._id+'"','switched');
        assert.equal(await profile(p),committees[1]._id);
        assert.equal(await other.evaluate('document.querySelector("select[aria-label=Committee]").value'),scope);
        assert.equal(await sibling.evaluate('document.querySelector("select[aria-label=Committee]").value'),scope);
        await sibling.close();
        await p.cmd('Page.bringToFront');
        await go(p,'/settings','.resource-capacity');
        await p.wait('document.querySelectorAll("option:disabled").length>=5','occupied slots');
        await go(p,'/members','.icon-button:enabled');
        await click(p,'.icon-button');
        await p.wait('document.querySelector(".modal .field input")','add member');
        const focus=(page,sel)=>page.evaluate('(()=>{const el=document.querySelector('+JSON.stringify(sel)+');el.focus();const s=getComputedStyle(el);return [s.borderColor,s.borderWidth,s.boxShadow,s.outlineStyle]})()');
        const style=await focus(p,'.modal .field input');
        await go(p,'/messages','.chat-compose input');
        assert.deepEqual(await focus(p,'.chat-compose input'),style);
        const m=await device(early,true);
        await profile(m);
        await go(m,'/settings','select[aria-label=Language]');
        assert.equal(await m.evaluate('!!document.querySelector(".resource-capacity")'),false);
        await go(m,'/','.next-installment button');
        assert.equal(await m.evaluate('document.querySelectorAll(".category [aria-expanded=true]").length'),0);
        await click(m,'.committee-balance button');
        await m.wait('document.querySelector(".committee-balance a")','distribution trigger');
        assert.deepEqual(await m.evaluate(`(()=>{
            const box=document.querySelector('.committee-balance');
            return [box.querySelector('a').search,!!box.querySelector('.section-head strong'),
                getComputedStyle(box.querySelector('.home-final-amount')).color];
        })()`),['?report=distribution',false,'rgb(16, 117, 82)']);
        await click(m,'.committee-balance button');
        await click(m,'.next-installment button');
        await m.wait('document.querySelector(".next-installment time")','window');
        assert.equal(await m.evaluate('document.querySelector(".next-installment time").innerText'),'20..25/01/2098');
        for(const width of [320,360,390,768,1280]){
            await m.cmd('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:true});
            assert.ok(await m.evaluate('document.documentElement.scrollWidth<=innerWidth'));
        }
        console.log('PASS independent profiles, switching, Settings, computed focus, five widths');
    }});
    // Only the disposable process advances its clock. Exercise the real transaction
    // after HTTP authorization has already been tested with the current clock.
    // Allow the shared enrollment/renewal window to close before 15 activations.
    await new Promise(resolve=>setTimeout(resolve,65000));
    for(const {_id,dueDay} of committees){
        const selectedCommittee=await Committee.findById(_id);
        const members=[];
        for(let i=0;i<3;i++){
            const {member}=await ctx.provision({...fresh,scope:_id},{
                name:'Fixture '+i,username:'slot'+dueDay+'m'+i,password,monthlyInstallment:1000});
            members.push(member.id);
        }
        const first=Math.max(1,dueDay-5);
        const year=dueDay===5?2099:2098;
        for(const [index,day] of [[0,first-1],[0,first],[1,dueDay],[2,dueDay+1]]){
            const now=Date.UTC(year,0,day)-19800000;
            const actual=day>dueDay?1010:1000;
            const req={user:{_id:selectedCommittee.admin,selectedCommittee,role:'Admin'},get:()=>null,params:{},
                body:{member:members[index],operationId:randomUUID(),day,period:period(new Date(now)),
                    principal:'0.00',minimum:actual.toFixed(2),actual}};
            const res={status(n){this.code=n;return this},json(data){this.data=data}};
            mock.timers.enable({apis:['Date'],now});
            try{await write('deposit')(req,res)}finally{mock.timers.reset()}
            assert.equal(res.code,day<first?409:200);
            if(day>=first)assert.equal(res.data.receipt.fine,day>dueDay?'10.00':'0.00');
        }
        assert.equal(await Deposit.countDocuments({committee:_id}),3);
    }
    console.log('PASS all five first windows, early rejection, IST deadline and next-day fine on stored receipts');
}
