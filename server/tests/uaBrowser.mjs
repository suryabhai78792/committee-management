import assert from 'node:assert/strict';
import {browser} from './m29Devices.mjs';

export async function verify(ctx){
    const {origin,member,password,rawLogin,api,b2}=ctx;
    const pin='493681';
    assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);

    const text=value=>'document.body.innerText.includes('+JSON.stringify(value)+')';

    async function fill(page,name,value){
        await page.evaluate(
            'document.querySelector('+JSON.stringify('input[name="'+name+'"]')+').focus()'
        );
        await page.cmd('Input.insertText',{text:value});
    }

    async function submit(page){
        await page.evaluate(
            'document.querySelector(".login-card form").requestSubmit()'
        );
    }

    async function unlock(page){
        await page.wait(text('App locked'),'lock screen');
        await fill(page,'pin',pin);
        await submit(page);
        await page.wait('!document.querySelector(".login-card")','unlocked');
    }

    return browser({...ctx,scenario:async device=>{
        const fresh=await rawLogin(member);
        const page=await device(fresh,true);

        await page.wait(text('Set up App Lock'),'mandatory enrollment');
        await api(fresh,'summary',undefined,401);

        await fill(page,'password',password);
        await fill(page,'pin',pin);
        await fill(page,'confirm',pin);
        await submit(page);

        await page.wait('!document.querySelector(".login-card")','enrollment completed');

        assert.equal(await page.evaluate(
            'Boolean(localStorage.getItem("committee_token") || localStorage.getItem("committee_user"))'
        ),false);

        console.log('PASS mobile mandatory PIN enrollment and no legacy token storage');

        await page.cmd('Page.reload');
        await unlock(page);

        console.log('PASS reload lock and correct PIN unlock');

        await page.network(true);
        await page.wait(text('App locked'),'offline lock');

        assert.equal(await page.evaluate(
            'Boolean(document.querySelector(".chat, .welcome, main.page"))'
        ),false);

        await page.network(false);
        await page.wait('navigator.onLine','online restored');
        await unlock(page);

        console.log('PASS offline lock and online unlock');

        await api(b2,'auth/me');

        console.log('PASS independent device remains authorized');

        await page.cmd('Page.reload');
        await page.wait(text('App locked'),'second reload lock');

        assert.equal(await page.evaluate(
            'document.documentElement.scrollWidth <= innerWidth'
        ),true);

        console.log('PASS mobile lock screen geometry');

        await unlock(page);

        if(!process.argv.includes('--remote-only')){
        const tab=await page.another();
        await tab.cmd('Page.bringToFront');
        await page.wait('document.hidden','background tab');

        console.log('Waiting 65 seconds for background lock');
        await new Promise(resolve=>setTimeout(resolve,65000));

        await page.wait(text('App locked'),'background timeout');
        await tab.wait(text('App locked'),'shared tab lock');

        console.log('PASS background timeout and multi-tab lock');

        await tab.close();
        await page.cmd('Page.bringToFront');
        await unlock(page);

        console.log('Waiting 305 seconds for inactivity lock');
        await new Promise(resolve=>setTimeout(resolve,305000));

        await page.wait(text('App locked'),'inactivity timeout');
        console.log('PASS five-minute inactivity timeout');
        await unlock(page);
        }

        const authorized=await ctx.login(member);
        await api(authorized,'auth/me');
        await api(authorized,'auth/sessions/'+fresh.sessionId,undefined,200,'DELETE');

        await page.cmd('Page.reload');

        await page.wait(
            'document.querySelector("input[autocomplete=username]")',
            'revoked device returns to login'
        );

        await api(authorized,'auth/me');

        console.log('PASS remote logout and surviving independent device');
    }});
}