import assert from 'node:assert/strict';
import {browser} from './m29Devices.mjs';
import {User} from '../models/index.js';
export async function verify(ctx){
    const {api,origin,mail,password,login,group,a,until}=ctx;
    assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);
    const globalId='fixture@spriti.com',mobile='919000000000';
    const available=async id=>(await api(null,'auth/availability',{globalId:id})).available;
    assert.equal(await available('ADMIN'),false);
    assert.equal(await available(globalId),true);
    const emails=['one@example.invalid','two@example.invalid'];
    const complete=email=>fetch(origin+'/api/auth/complete',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({purpose:'signup',password,token:mail.last(email,'signup')})});
    await Promise.all(emails.map(email=>api(null,'auth/signup',{name:'Fixture',address:'Synthetic',email,
        globalId:globalId.toUpperCase(),mobile:'+'+mobile,password,confirm:password},202)));
    assert.ok(emails.every(email=>mail.last(email,'signup')));
    const outcomes=await Promise.all(emails.map(complete));
    assert.deepEqual(outcomes.map(r=>r.status).sort(),[200,400]);
    assert.equal(await User.countDocuments({globalId}),1);
    assert.equal((await complete(emails[outcomes.findIndex(r=>r.ok)])).status,400);
    assert.equal(await available(globalId),false);
    const owner=await login({username:globalId,role:'Member'});
    assert.deepEqual((await api(owner,'committees')).committees,[]);
    if(process.argv.includes('--otp-ui'))return (await import('./v20OtpBrowser.mjs')).verify({...ctx,owner,mobile});
    await (await import('./v20Otp.mjs')).verify({...ctx,owner,mobile,globalId});
    assert.deepEqual((await api(owner,'committees')).committees.map(row=>row._id),[group.id]);
    console.log('PASS signup collision, email replay denial, login, consent, scoped membership');
    await browser({origin,until,scenario:async device=>{
        const page=await device(null,true);
        await page.wait('document.querySelector("a[href$=signup]")','signup link');
        await page.evaluate('document.querySelector("a[href$=signup]").click()');
        await page.wait('document.querySelector("input[autocapitalize]")','signup');
        await page.evaluate('document.querySelector("input[autocapitalize]").focus()');
        await page.cmd('Input.insertText',{text:'MiXeD@SPRITI.COM'});
        await page.wait('document.activeElement.value==="mixed" && document.body.innerText.includes("User ID available")','canonical ID');
        for(const width of [320,360,390,768,1280]){
            await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
            assert.ok(await page.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector("input[autocapitalize]").getBoundingClientRect().width>40'));
        }
        console.log('PASS Chrome signup lowercase, availability and five widths');
    }});
}
