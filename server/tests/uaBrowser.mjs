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
        await page.evaluate('performance.clearResourceTimings();performance.mark("unlock")');
        await submit(page);
        await page.wait('!document.querySelector(".login-card")','unlocked');
        await page.wait('document.querySelector(".next-installment")','member dashboard');
        console.log('TIMING',JSON.stringify(await page.evaluate(`({
          total:Math.round(performance.now()-performance.getEntriesByName("unlock").at(-1).startTime),
          dom:Math.round(performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd),
          requests:performance.getEntriesByType('resource').filter(e=>e.name.includes('/api/')).map(e=>[new URL(e.name).pathname.split('/').pop(),Math.round(e.duration)])
        })`)));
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

        if(process.argv.includes('--resume-check')){
            await page.evaluate(`window.savedCard=document.querySelector('.next-installment');
                performance.clearResourceTimings();
                document.addEventListener('visibilitychange',()=>{
                    if(!document.hidden)requestAnimationFrame(()=>requestAnimationFrame(()=>{
                        window.resumeMs=performance.now()-window.foregroundAt;
                    }));
                });
                true`);
            const sibling=await page.another();
            await sibling.wait(text('App locked'),'new tab authorization');
            await page.wait('document.hidden','suspended');
            await page.evaluate('window.foregroundAt=performance.now()');
            await page.cmd('Page.bringToFront');
            await page.wait('window.resumeMs>=0','foreground paint');
            const metrics=await page.evaluate(`[Math.round(window.resumeMs),
                window.savedCard===document.querySelector('.next-installment'),
                performance.getEntriesByType('resource').filter(e=>/\\/(summary|renew)$/.test(e.name)).length]`);
            assert.equal(metrics[1],true);
            console.log('PASS warm resume ms, same DOM, summary/renew requests',metrics);
            await sibling.close();
            const restarted=await page.restart();
            await restarted.wait(text('App locked'),'full process restart');
            assert.equal(await restarted.evaluate('!!document.querySelector("main.page")'),false);
            console.log('PASS fresh Chrome process requires PIN');
            return;
        }

        if(!process.argv.includes('--remote-only')){
        const tab=await page.another();
        await tab.cmd('Page.bringToFront');
        await page.wait('document.hidden','background tab');
        await tab.wait(text('App locked'),'fresh tab requires PIN');
        await new Promise(resolve=>setTimeout(resolve,65000));
        await page.cmd('Page.bringToFront');
        await page.wait('!document.hidden && document.querySelector(".next-installment")','ordinary resume');
        await tab.close();
        console.log('PASS ordinary background resume after 65 seconds and fresh tab isolation');
        await new Promise(resolve=>setTimeout(resolve,305000));
        await page.wait('document.querySelector(".next-installment")','idle resume');
        console.log('PASS five-minute inactivity preserves unlocked session');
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
