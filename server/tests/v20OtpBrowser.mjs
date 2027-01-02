import {browser} from './m29Devices.mjs';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';

export async function verify(ctx){
    const {a,owner,mobile,api,group}=ctx;
    const button=title=>'Array.from(document.querySelectorAll("button")).find(x=>x.textContent.includes('+JSON.stringify(title)+')&&!x.disabled)';
    async function click(page,title){
        const query=button(title);
        await page.wait(query,title);
        await page.evaluate(query+'.click()');
    }
    async function enter(page,selector,value){
        await page.wait('document.querySelector('+JSON.stringify(selector)+')','input');
        await page.evaluate('document.querySelector('+JSON.stringify(selector)+').focus()');
        await page.cmd('Input.insertText',{text:value});
    }
    async function geometry(page,selector){
        for(const width of [320,360,390,768,1280]){
            await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
            assert.ok(await page.evaluate('(()=>{const x=document.querySelector('+JSON.stringify(selector)+');return x&&x.scrollWidth<=x.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth})()'),'overflow '+selector+' '+width);
        }
    }
    await browser({...ctx,scenario:async device=>{
        const admin=await device(a,true),member=await device(owner,true);
        for(const p of [admin,member]){
            await p.wait('document.querySelector(".use-pin,main.page,.membership-inbox")','session');
            if(await p.evaluate('!!document.querySelector(".use-pin")')){
                await p.evaluate('document.querySelector(".use-pin").click()');
                await enter(p,'input[name=pin]','493681');
                await p.evaluate('document.querySelector(".login-card form").requestSubmit()');
            }
        }
        await member.wait('document.querySelector(".membership-inbox")','no-committee inbox');
        await admin.wait('document.querySelector("a[href*=members]")','admin');
        await admin.evaluate('document.querySelector("a[href*=members]").click()');
        await click(admin,'Add Member');
        await enter(admin,'form input[type=tel]',mobile);
        await click(admin,'Search User');
        await admin.wait('document.querySelector("form input[type=number]:enabled") && document.body.innerText.includes("Only an eligible account")','lookup completed');
        await enter(admin,'form input[type=number]','175');
        if(process.argv.includes('--review-v3')){
            await click(admin,'Create invitation');
            await admin.wait(button('Check status'),'pending invitation');
            await geometry(admin,'form.stack');
            await click(member,'Refresh invitations');
            await member.wait(button('Accept invitation'),'authenticated consent');
            await geometry(member,'.membership-inbox');
            assert.equal((await api(owner,'committees')).committees.length,0);
            await click(member,'Accept invitation');
            await member.wait('document.querySelector("main.page")','first committee selection');
            await click(admin,'Check status');
            await admin.wait('document.body.innerText.includes("fixture@spriti.com")','accepted profile');
            assert.equal((await api(owner,'committees')).committees[0]?._id,group.id);
            console.log('PASS direct consent before first committee, authenticated acceptance, five widths');
            return;
        }
        await click(admin,'Send OTP');
        await admin.wait('document.querySelector("form input[type=password]")','pending');
        await geometry(admin,'form.stack');
        await click(member,'Refresh invitations');
        await member.wait(button('I consent'),'recipient notification');
        await geometry(member,'.membership-inbox');
        assert.equal((await api(owner,'committees')).committees.length,0);
        await click(member,'I consent');
        // Do not include body content, the code or raw requests in test diagnostics.
        let otp;
        for(let i=0;i<100&&!otp;i++){
            await delay(80);
            otp=await member.evaluate('document.querySelector(".membership-inbox article strong")?.textContent.slice(-6)');
        }
        assert.ok(/^[0-9]{6}$/.test(otp),'recipient reveal failed');
        await member.evaluate('document.querySelector(".membership-inbox article button").click()');
        await click(admin,'Check status');
        await admin.wait('document.body.innerText.includes("fixture@spriti.com")','consented identity');
        await enter(admin,'form input[type=password]',otp);
        await click(admin,'Verify & Add Member');
        await admin.wait('!document.querySelector("form input[type=password]")','member creation');
        assert.equal((await api(owner,'committees')).committees[0]?._id,group.id);
        console.log('PASS two isolated Chrome profiles, no-committee inbox, consent, verification, Add Member and five widths');
    }});
}
