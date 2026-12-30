import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {Invitation} from '../controllers/memberships.js';
import {ActivityLog,User,Committee,Deposit} from '../models/index.js';
import {browser} from './m29Devices.mjs';
import {period} from '../controllers/accounting.js';

export async function verify(ctx){
    const {api,a,b,c,fresh,origin,password,group,member}=ctx;
    const body={name:'Target',duration:1,startDate:'2099-01-10'};
    assert.equal((await api(c,'committees')).quota.maximum,0);
    await api(c,'committees',body,409);
    const {committee}=await api(fresh,'committees',body,201);
    const scope=committee._id,admin={...fresh,scope};
    await api({...b,scope},'committee',undefined,403);
    const add=(name,status=200)=>ctx.provision(admin,{username:name,name,password,mobile:'0000000000',monthlyInstallment:100},status);
    const p=period(new Date()),start=p-2;
    await Committee.updateOne({_id:group.id},{$set:{duration:1,startedAt:new Date(Date.UTC(Math.floor(start/12),start%12,5)),
        dueDay:5,financeRevision:0,electorateVersion:0,openingCash:0,liabilities:0,policies:[{from:start,rate:2,daily:10}]}});
    await User.updateOne({_id:member.id},{$set:{mobile:'0000000000',monthlyInstallment:125}});
    const {bill}=await api(a,'loans/overview?member='+member.id);
    const {receipt}=await api(a,'deposits',{operationId:randomUUID(),member:member.id,period:p,day:bill.day,
        minimum:bill.minimum,principal:bill.principal,actual:bill.minimum});
    const history='deposits?year='+Math.floor(p/12)+'&month='+(p%12+1);
    assert.deepEqual((await api(b,history)).deposits[0].receipt,receipt);
    const original=await add('local');
    const wrong=await ctx.login({username:original.member.email,role:'Member'});
    assert.equal((await api(b,'committees')).committees.length,1);
    const invite=async()=>{
        const {code}=await api(b,'membership/code',{});
        const form={name:'Linked',code,installment:300,userId:member.id};
        await api(admin,'membership/invite',form);
        await api(admin,'membership/invite',form,409);
        const {pending}=await api(b,'membership');
        assert.equal(pending.committee,'Target');
        return pending.request;
    };
    const next=randomUUID(),answer=request=>({request,password:next,confirmPassword:next});
    let request=await invite();
    await api(wrong,'membership/accept',answer(request),409);
    await api(b,'membership/reject',{request});
    await api(b,'membership/accept',answer(request),409);
    request=await invite();
    await api(a,'membership/cancel',{request},409);
    await api(admin,'membership/cancel',{request});
    await api(b,'membership/accept',answer(request),409);
    request=await invite();
    await Invitation.updateOne({request},{$set:{expires:new Date(0)}});
    await api(b,'membership/accept',answer(request),409);
    request=await invite();
    const before=await User.findById(member.id).lean();
    const createAudit=ActivityLog.create;
    try{
        ActivityLog.create=async()=>{throw Error('Synthetic audit interruption')};
        await api(b,'membership/accept',answer(request),500);
    }finally{ActivityLog.create=createAudit}
    assert.equal((await api(b,'membership')).pending.request,request);
    assert.equal((await api(admin,'members')).capacity.used,1);
    await api(b,'membership/accept',answer(request));
    await api(b,'auth/me',undefined,401);
    const shared=await ctx.enrollFixture(await api(null,'auth/login',{username:'member',role:'Member',password:next}),next);
    const list=(await api(shared,'committees')).committees;
    assert.equal(list.length,2);
    const linked=list.find(x=>x._id===scope).membershipId;
    assert.notEqual(linked,member.id);
    assert.equal((await User.findById(member.id)).monthlyInstallment,before.monthlyInstallment);
    await api(shared,'membership/accept',answer(request),409);
    const again=await api(shared,'membership/code',{});
    await api(admin,'membership/invite',{code:again.code,userId:member.id,name:'Duplicate',installment:1},409);
    const second={...shared,scope},first={...shared,scope:group.id};
    assert.deepEqual((await api(first,history)).deposits[0].receipt,receipt);
    assert.equal((await api(second,history)).deposits.length,0);
    assert.equal((await api(admin,'members')).members.find(m=>m.id===linked).canReset,false);
    assert.equal((await api(second,'members/me')).member.id,linked);
    assert.equal((await api(first,'members/me')).member.id,member.id);
    assert.equal((await api(second,'summary')).dashboard.member.nextInstallment.installment,'300.00');
    await api(second,'members',undefined,403);
    for(const [auth,id] of [[admin,linked],[a,member.id]]){
        await api(auth,'members/'+id,{password,confirmPassword:password},403,'PUT');
    }
    const msg=await api(second,'messages',{body:'Only linked committee',clientMessageId:randomUUID()},201);
    assert.equal(msg.message.sender._id,linked);
    const sync=await api(second,'messages/sync',{committeeId:scope,anchor:true});
    assert.equal(sync.userId,linked);
    await api(first,'messages/sync',{committeeId:scope,anchor:true},403);
    console.log('PASS acceptance, cancel, expiry, rejection, wrong account, duplicate, reset, legacy and message scope');
    await browser({...ctx,scenario:async device=>{
        const browserMember=await ctx.enrollFixture(await api(null,'auth/login',{username:'member',role:'Member',password:next}),next); const p=await device(browserMember,true);
        const profile=async page=>{
            if(await page.evaluate('location.pathname!=="/"')){
                await page.evaluate('document.querySelector(".bottom-nav a").click()');
                await page.wait('document.querySelector("button[aria-label=Profile]")','Home before Profile');
            }
            await page.evaluate('document.querySelector("button[aria-label=Profile]").click()');
            await page.wait('document.querySelector(".profile-committee")','profile');
            assert.equal(await page.evaluate('!!document.querySelector(".identity select,.universal-profile form:not(details form)")'),false);
            const name=await page.evaluate('document.querySelector(".profile-committee").textContent');
            await page.evaluate('[...document.querySelectorAll(".drawer-link")].find(b=>b.innerText.includes("Settings")).click()');
            await page.wait('document.querySelector("a[href=\'/settings/committee\']")','committee category');
            await page.evaluate('document.querySelector("a[href=\'/settings/committee\']").click()');
            await page.wait('document.querySelector("a[href=\'/settings/committee/switch\']")','switch link');
            await page.evaluate('document.querySelector("a[href=\'/settings/committee/switch\']").click()');
            await page.wait('document.querySelector("select[aria-label=Committee]")','settings switch');
            assert.equal(await page.evaluate('document.querySelector("select[aria-label=Committee]").selectedOptions[0].textContent'),name);
            return page.evaluate('document.querySelector("select[aria-label=Committee]").value');
        };
        assert.equal(await profile(p),scope);
        const sibling=await p.another();
        assert.equal(await profile(sibling),scope);
        const other=await device(await ctx.enrollFixture(await api(null,'auth/login',{username:'member',role:'Member',password:next}),next),true);
        assert.equal(await profile(other),scope);
        await p.cmd('Page.bringToFront');
        await p.wait('!document.hidden','visible');
        await p.evaluate('(()=>{const s=document.querySelector("select[aria-label=Committee]");s.value="'+group.id+'";s.dispatchEvent(new Event("change",{bubbles:true}))})()');
        await p.wait('document.querySelector("select[aria-label=Committee]")?.value==="'+group.id+'"','switched');
        assert.equal(await profile(p),group.id);
        for(const page of [sibling,other])assert.equal(await page.evaluate('document.querySelector("select[aria-label=Committee]").value'),scope);
        await p.cmd('Page.navigate',{url:origin+'/settings/committee/info'});
        await p.wait('document.querySelector(".use-pin, .membership-requests summary")','settings or lock');
        if(await p.evaluate('!!document.querySelector(".use-pin")')){
            await p.evaluate('document.querySelector(".use-pin").click()');
            await p.evaluate('document.querySelector("input[name=pin]").focus()');
            await p.cmd('Input.insertText',{text:'493681'});
            await p.evaluate('document.querySelector(".login-card form").requestSubmit()');
        }
        await p.wait('document.querySelector(".membership-requests summary")','Member requests');
        await p.evaluate('document.querySelector(".membership-requests summary").click()');
        await p.wait('document.querySelector(".membership-requests").innerText.includes("Generate invitation code")','personal code');
        assert.equal(await p.evaluate('!!document.querySelector(".membership-requests input[name=installment]")'),false);
        const browserAdmin=await ctx.login({username:'fresh',role:'Admin'}); const owner=await device(browserAdmin,true);
        await owner.cmd('Page.navigate',{url:origin+'/members'});
        await owner.wait('document.querySelector(".use-pin, .membership-requests")','members or lock');
        if(await owner.evaluate('!!document.querySelector(".use-pin")')){
            await owner.evaluate('document.querySelector(".use-pin").click()');
            await owner.evaluate('document.querySelector("input[name=pin]").focus()');
            await owner.cmd('Input.insertText',{text:'493681'});
            await owner.evaluate('document.querySelector(".login-card form").requestSubmit()');
        }
        await owner.wait('document.querySelector(".membership-requests")?.innerText.includes("2 of 15")','server capacity');
        await owner.evaluate('document.querySelector(".page-title .icon-button").click()');
        await owner.wait('document.querySelector(".modal form input[type=tel]")','mobile first');
        const design=await owner.evaluate(`(()=>{
            const form=document.querySelector('.modal form'),button=form.querySelector('button.primary');
            const style=getComputedStyle(button);
            return [form.querySelector('input').type,form.querySelectorAll('input[type=password]').length,
                button.innerText,style.backgroundColor,style.borderRadius,style.padding,style.fontWeight];
        })()`);
        assert.deepEqual(design,['tel',0,'Add Member','rgb(104, 76, 230)','11px','12px 15px','650']);
        await owner.evaluate('document.querySelector(".modal input[type=tel]").focus()');
        await owner.cmd('Input.insertText',{text:'0000000000'});
        await owner.wait('document.querySelector(".modal form")?.innerText.includes("@spiriti.com")','automatic lookup');
        assert.equal(await owner.evaluate('Array.from(document.querySelectorAll(".modal input:not([type=tel])")).every(i=>!i.value)'),true);
        await owner.evaluate('document.querySelector(".modal").dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))');
        await owner.wait('!document.querySelector(".modal")','dismiss add member');
        console.log('PASS mobile-first, no unauthorized autofill, original Add Member styles');
        await owner.evaluate('document.querySelector(".membership-requests summary").click()');
        await owner.wait('document.querySelector(".membership-requests input[name=code]")','Admin invitation form');
        await owner.close();
        await other.cmd('Page.bringToFront');
        await api(admin,'members/'+linked,{active:false},200,'PUT');
        await api(second,'summary',undefined,403);
        await api(first,'committee');
        await other.wait('!document.querySelector("main.page") && ![...document.querySelectorAll("select[aria-label=Committee] option")].some(o=>o.value==="'+scope+'")','revoked committee removed');
    }});
    assert.ok(await User.exists({_id:linked,active:false}));
    assert.equal((await api(admin,'members')).capacity.used,2);
    const {code}=await api(shared,'membership/code',{});
    await api(admin,'membership/invite',{code,userId:member.id,name:'Recreate',installment:1},409);
    assert.equal(await ActivityLog.countDocuments({committee:scope,action:'membership.accepted'}),1);
    console.log('PASS shared Member independent tabs and devices, access revocation preserves local identities');
    console.log('Waiting 65 seconds for security rate-limit window');
    await new Promise(resolve=>setTimeout(resolve,65000));

    for(let i=0;i<12;i++)await add('fixture'+i);
    const replies=await Promise.all([1,2,3].map(async i=>{
        const email='race'+i+'@example.invalid';
        await api(admin,'members',{name:'Concurrent',globalId:'race'+i,email,mobile:'0000000000',address:'Fixture',monthlyInstallment:100},202);
        return fetch(origin+'/api/auth/complete',{method:'POST',headers:{'content-type':'application/json'},
            body:JSON.stringify({purpose:'invite',token:ctx.mail.last(email,'invite'),password,confirm:password})});
    }));
    assert.deepEqual(replies.map(r=>r.status).sort(),[200,409,409]);
    await add('sixteenth',409);
    assert.deepEqual((await api(admin,'members')).capacity,{maximum:15,used:15,remaining:0});
    assert.equal((await api(a,'members')).capacity.used,1);
    assert.equal(await Deposit.countDocuments({member:linked}),0);
    assert.deepEqual((await api(first,history)).deposits[0].receipt,receipt);
    assert.ok(await Committee.exists({_id:scope}));
    assert.ok(original.member.id);
    console.log('PASS 15 occupied incl inactive, activation race 200/409/409, sixteenth denied, independent owners');
}
