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
        await page.wait(text('Unlock Committee'),'lock screen');
        await page.evaluate('document.querySelector(".use-pin").click()');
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
        await page.wait('document.querySelector(".connection.down")&&document.querySelector(".next-installment")','offline read only');
        assert.equal(await page.evaluate('!!document.querySelector(".use-pin")'),false);

        await page.network(false);
        await page.wait('navigator.onLine','online restored');
        await page.wait('document.querySelector(".next-installment")','retained dashboard');
        console.log('PASS active offline read-only and reconnect');
        if(process.argv.includes('--expiry-check')){
            await page.network(true);
            await page.evaluate('const clock=Date.now;Date.now=()=>clock()+86400000*90;dispatchEvent(new Event("pageshow"));true');
            await page.wait('document.querySelector(".use-pin")&&!document.querySelector(".next-installment")','offline expiry');
            console.log('PASS simulated expired offline session masks dashboard');
            return;
        }

        await api(b2,'auth/me');

        console.log('PASS independent device remains authorized');

        await page.cmd('Page.reload');
        await page.wait(text('Unlock Committee'),'second reload lock');

        assert.equal(await page.evaluate(
            'document.documentElement.scrollWidth <= innerWidth'
        ),true);

        console.log('PASS mobile lock screen geometry');

        if(process.argv.includes('--cache-review')){
            const bytes=await page.evaluate(`new Promise(resolve=>{
                const db=indexedDB.open('committee-pages-v1');
                db.onsuccess=()=>{
                    const rows=db.result.transaction('pages').objectStore('pages').getAll();
                    rows.onsuccess=()=>resolve(rows.result.reduce((sum,r)=>sum+r.ciphertext.byteLength,0));
                };
            })`);
            assert.ok(bytes>0);
            assert.equal(await page.evaluate('!!document.querySelector(".app-shell[inert] .page .dash-panel")'),true);
            assert.equal(await page.evaluate('!!document.querySelector("main.page,.next-installment,.daily,.summary-strip")'),false);
            await page.evaluate(`(()=>{
                const open=XMLHttpRequest.prototype.open,send=XMLHttpRequest.prototype.send;
                XMLHttpRequest.prototype.open=function(method,url,...args){
                    this.slow=new URL(url,location.href).pathname==='/api/summary';
                    return open.call(this,method,url,...args);
                };
                XMLHttpRequest.prototype.send=function(...args){
                    if(!this.slow)return send.apply(this,args);
                    setTimeout(()=>send.apply(this,args),1800);
                };
            })()`);
            await unlock(page);
            assert.equal(await page.evaluate(text('Last saved summary')),true);
            await page.wait('!document.body.innerText.includes("Last saved summary") && document.querySelector(".next-installment")','fresh summary');
            console.log('PASS encrypted preview before delayed response, ciphertext bytes',bytes);
            await page.network(true);
            await page.wait('document.querySelector(".connection.down")','network down');
            await page.evaluate('window.fetch=async()=>new Response("expired",{status:403});true');
            await page.network(false);
            await page.wait('navigator.onLine&&!document.querySelector(".connection.down")','device returns');
            await new Promise(resolve=>setTimeout(resolve,350));
            assert.equal(await page.evaluate('!!document.querySelector(".connection.back")'),false);
            console.log('PASS no false recovery on simulated gateway denial');
            return;
        }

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
            await sibling.wait(text('Unlock Committee'),'new tab authorization');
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
            await restarted.wait(text('Unlock Committee'),'full process restart');
            assert.equal(await restarted.evaluate('!!document.querySelector("main.page")'),false);
            console.log('PASS fresh Chrome process requires PIN');
            return;
        }

        if(!process.argv.includes('--remote-only')){
        const tab=await page.another();
        await tab.cmd('Page.bringToFront');
        await page.wait('document.hidden','background tab');
        await tab.wait(text('Unlock Committee'),'fresh tab requires PIN');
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
