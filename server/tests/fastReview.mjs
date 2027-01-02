import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {applyPage} from '../../client/src/services/pageVault.js';
import {User} from '../models/index.js';

export async function sync({origin,a,b,group,member}){
    assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);
    const grant=await fetch(origin+'/api/auth/offline-grant',{
        method:'POST',headers:{Authorization:'Bearer '+a.token,'X-Committee-Id':group.id,
            'Content-Type':'application/json'},body:JSON.stringify({verified:true,attempts:50})
    });
    assert.equal(grant.status,403);
    assert.equal((await grant.json()).envelope,undefined);
    console.log('PASS unverified device denied despite authenticated session');
    const {enrollmentFixture}=await import('./androidEnrollment.mjs');
    await enrollmentFixture(origin,a,group.id);
    const get=(who,cursor='initial')=>fetch(origin+'/api/members',{headers:{
        Authorization:'Bearer '+who.token,'X-Committee-Id':group.id,'X-Page-Cursor':cursor
    }});
    const first=await (await get(a)).json();
    assert.equal(first.kind,'full');
    const saved=await applyPage(first);
    assert.equal((await get(b,saved.cursor)).status,403);
    const started=performance.now();
    const same=await (await get(a,saved.cursor)).json();
    assert.equal(same.kind,'same');
    console.log('PASS unchanged members',Math.round(performance.now()-started),'ms bytes full/same',
        Buffer.byteLength(JSON.stringify(first)),Buffer.byteLength(JSON.stringify(same)));
    const original=await User.findById(member.id).select('name').lean();
    try{
        await User.updateOne({_id:member.id},{$set:{name:'Test Rename'}});
        const patch=await (await get(a,saved.cursor)).json();
        assert.equal(patch.kind,'patch');
        assert.equal(patch.fields.find(f=>f.name==='members').rows.filter(row=>typeof row==='object').length,1);
        const result=await applyPage(patch,saved);
        assert.ok(result.data.members.some(m=>m.name==='Test Rename'));
        assert.equal((await (await get(a,'invalid')).json()).kind,'full');
        console.log('PASS missed change, scoped cursor, access denied, invalid recovery');
    }finally{await User.updateOne({_id:member.id},{$set:{name:original.name}})}
}

export async function review({cmd,evaluate,wait,network},role){
    const go=path=>evaluate("history.pushState({},'','"+path+"');dispatchEvent(new PopStateEvent('popstate'));true");
    await wait('document.querySelector(".dash-panel")','home');
    await wait('document.querySelector(".daily,.next-installment")','dashboard data');
    const timing=()=>evaluate(`(()=>{
        const requests=performance.getEntriesByType('resource').filter(r=>r.name.includes('/api/'));
        return {home:Math.round(performance.now()),requests:requests.length,bytes:requests.reduce((a,r)=>a+r.transferSize,0)};
    })()`);
    console.log('HOME',role,await timing());
    console.log('STARTUP',role,await evaluate(`JSON.stringify(performance.getEntriesByType('resource')
        .filter(r=>r.name.includes('/api/')).map(r=>[new URL(r.name).pathname.split('/')[2],
        Math.round(r.startTime),Math.round(r.duration)]))`));
    if(process.argv.includes('--baseline')||process.argv.includes('--timing-only'))return;
    assert.equal(await evaluate('!!document.querySelector(".connection")'),false);
    const encryptedCount=()=>evaluate(`new Promise(resolve=>{
        const req=indexedDB.open('committee-pages-v1');
        req.onsuccess=()=>{const q=req.result.transaction('pages').objectStore('pages').getAll();
          q.onsuccess=()=>resolve(q.result.every(r=>r.vault===1&&r.ciphertext instanceof ArrayBuffer&&!r.data)?q.result.length:0)};
    })`);
    let count=await encryptedCount();
    for(let i=0;!count&&i<40;i++){await delay(125);count=await encryptedCount()}
    assert.ok(count>0);
    console.log('PASS encrypted pages',role,count);
    await go('/notifications');
    await wait('document.querySelector(".route-bar.notices")','notifications');
    for(const width of [320,360,390,768,1280]){
        await cmd('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
        assert.equal(await evaluate(`(()=>{
            const [back,title,msg,help]=document.querySelector(".route-bar.notices").children;
            const box=e=>e.getBoundingClientRect();
            return back.ariaLabel==="Back"&&msg.ariaLabel==="Messages"&&help.ariaLabel.includes("help")
                &&box(back).right<=box(title).left&&box(title).right<=box(msg).left&&box(msg).right<=box(help).left
                &&box(help).right<=innerWidth&&!document.querySelector('main [aria-label="Messages"]')
        })()`),true);
    }
    await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
    await evaluate('document.querySelector(".route-bar [aria-label=Messages]").click()');
    await wait('location.pathname==="/messages"','message destination');
    await go('/');
    await wait('document.querySelector(".dash-panel")','return home');
    console.log('PASS notification header',role);
    const geometry=()=>evaluate(`['.topbar','.dash-panel','.page>.stack'].map(s=>document.querySelector(s).getBoundingClientRect().top)`);
    const before=await geometry();
    await evaluate(`window.original=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.send=function(...args){
        setTimeout(()=>window.original.apply(this,args),650)
    };dispatchEvent(new Event('committee:connected'));true`);
    await wait('document.querySelector(".sync-line")','line');
    const gap=await evaluate(`(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();
        return [r('.sync-line').height,r('.sync-line').top-r('.dash-panel').bottom]})()`);
    assert.deepEqual(gap,[3,0]);
    assert.deepEqual(await geometry(),before);
    await evaluate('XMLHttpRequest.prototype.send=window.original;true');
    await wait('!document.querySelector(".sync-line")','settled');
    assert.deepEqual(await geometry(),before);
    console.log('PASS loading',role);
    await evaluate('performance.clearResourceTimings();performance.mark("switch-start");true');
    await go('/history');
    await wait('document.querySelector(".recent-receipts")','prepared history');
    // Reconnect invalidates inactive deposits. Cached markup can appear while the
    // confirmation is in flight. Leaving then cancels that request on unmount.
    await wait(`performance.getEntriesByType('resource').some(r=>
        new URL(r.name).pathname==='/api/deposits' && r.responseStatus===200 && r.transferSize>0)`,
        'confirmed deposits after reconnect');
    await go('/');
    await wait('document.querySelector(".dash-panel")','prepared home');
    console.log('TAB RETURN',role,await evaluate(`(()=>{
        const requests=performance.getEntriesByType('resource').filter(r=>r.name.includes('/api/'));
        return {ms:Math.round(performance.now()-performance.getEntriesByName('switch-start').at(-1).startTime),
            resources:requests.map(r=>new URL(r.name).pathname.split('/')[2]),
            requests:requests.length,bytes:requests.reduce((total,r)=>total+r.transferSize,0)};
    })()`));
    await wait('!document.querySelector(".sync-line")','reconciliation complete');
    await evaluate('performance.clearResourceTimings()');
    await go('/history');
    await wait('document.querySelector(".recent-receipts")','warm history');
    await go('/');
    await wait('document.querySelector(".dash-panel")','warm home');
    await delay(350);
    const reads=await evaluate(`performance.getEntriesByType('resource').filter(r=>/\\/api\\/(summary|deposits|members|history)(\\?|$)/.test(r.name)).length`);
    assert.equal(reads,0);
    console.log('PASS warm return',role,reads);
    await evaluate('document.querySelector("[aria-label=Profile]").click()');
    for(const page of role==='Admin'?['history','download','settings','activity','messages']:['history','download','settings','messages']){
        await wait('document.querySelector(".drawer")?.offsetWidth>0','profile visible');
        assert.equal(await evaluate('document.querySelector(".drawer").innerText.includes("Complete account setup")'),false);
        await evaluate(`[...document.querySelectorAll('.drawer-link')].find(n=>n.innerText.toLowerCase().includes('${page}')).click()`);
        await wait(`location.pathname==='/${page}' && !document.querySelector('.topbar')`,page);
        const back=page==='messages'?'.msg-bar button':'.route-bar [aria-label=Back]';
        await wait(`document.querySelector('${back}')`,'profile back');
        await evaluate(`document.querySelector('${back}').click()`);
    }
    await wait('document.querySelector(".drawer")?.offsetWidth>0','profile returned');
    await evaluate('document.querySelector(".drawer [aria-label=Close]").click()');
    await wait('!document.querySelector(".drawer")','profile closed');
    console.log('PASS profile stack',role);
    for(const lang of ['both','en']){
        await go('/settings/application/language');
        await wait('document.querySelector("select[aria-label=Language]")','language');
        await evaluate(`(()=>{const s=document.querySelector('select[aria-label=Language]');s.value='${lang}';s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
        for(const width of [320,360,390,412,768,1280]){
            await cmd('Emulation.setDeviceMetricsOverride',{width,height:820,deviceScaleFactor:2,mobile:true});
            await go('/');
            await wait('document.querySelector(".monthly-deposits")','collection');
            const headings=await evaluate('[...document.querySelectorAll(".monthly-deposits th")].map(n=>n.textContent)');
            assert.equal(headings.join('|'),lang==='en'?'Mem.|Inst.|Repay.|Int.|Fine|Total|Loan|Bal.':'सदस्य|किस्त|वापसी|ब्याज|फाइन|कुल|नया लोन|शेष');
            assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
            await go('/settings');
            await wait('document.querySelectorAll(".settings-page nav").length===3','settings groups');
            assert.deepEqual(await evaluate('[...document.querySelectorAll(".settings-page nav")].map(n=>n.childElementCount)'),role==='Admin'?[4,5,4]:[3,3,4]);
            for(const path of role==='Admin'?['deposit','members','history']:['history']){
                await go('/'+path);
                await wait('document.querySelector(".route-bar h1")?.textContent.toLowerCase()==="'+path+'"',path);
                if(path==='deposit'){
                    await wait('document.querySelector(".summary-strip")','deposit geometry');
                    assert.equal(await evaluate(`(()=>{const n=document.querySelector('.table-wrap');
                        return n.getBoundingClientRect().right<=innerWidth && n.querySelectorAll('thead th').length===7})()`),true);
                }
                assert.equal(await evaluate(`(()=>{const h=document.querySelector('.route-bar h1'),r=h.getBoundingClientRect();
                    return Math.abs(r.x+r.width/2-innerWidth/2)<1&&getComputedStyle(h.parentNode).backgroundColor==='rgb(255, 255, 255)'})()`),true);
                await evaluate('document.querySelector(".route-bar button").click()');
                await wait('document.querySelector("dialog[open]")?.innerText.includes("No tutorial")','help');
                assert.equal(await evaluate('(()=>{const r=document.querySelector("dialog[open]").getBoundingClientRect();return Math.abs(r.width-innerWidth)<1&&Math.abs(r.height-innerHeight)<1})()'),true);
                await evaluate('document.querySelector("dialog button").click()');
                await wait('!document.querySelector("dialog[open]")','help closed');
                if(path==='members')assert.equal(await evaluate('!!document.querySelector(".page-title .icon-button")&&!document.querySelector(".membership-requests")'),true);
                if(path==='history')assert.equal(await evaluate('document.querySelectorAll(".recent-receipts").length'),1);
            }
            await go('/download');
            await wait('document.querySelector(".route-bar [aria-label=Back]")','secondary');
            assert.equal(await evaluate('document.querySelector(".route-bar h1")===null'),true);
            console.log('PASS routes',role,lang,width);
        }
    }
    await evaluate('document.querySelector(".route-bar [aria-label=Back]").click()');
    await wait('document.querySelector(".dash-panel")','back');
    await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:820,deviceScaleFactor:2,mobile:true});
    if(role==='Admin'){
        await go('/deposit');
        await wait('document.querySelector(".summary-strip")','register');
    }
    const table=()=>evaluate('document.querySelector(".summary-strip")?.textContent||""');
    const previous=await table();
    await network(true);
    await wait('document.querySelector(".connection.down")&&document.querySelector(".cache-note")','offline read only');
    const asOf=await evaluate('document.querySelector(".cache-note time")?.dateTime');
    assert.ok(Number.isFinite(Date.parse(asOf)),'server sync timestamp');
    await wait(`document.querySelector('.connection').offsetHeight===document.querySelector('.topbar,.route-bar').offsetHeight`,'connection height');
    assert.equal(await evaluate('document.querySelector(".connection").getBoundingClientRect().bottom-document.querySelector(".topbar,.route-bar").getBoundingClientRect().top'),0);
    assert.equal(await table(),previous);
    if(role==='Admin')assert.equal(await evaluate('document.querySelector("[data-action=add]").disabled'),true);
    await go('/history');
    await wait('document.querySelector(".recent-receipts")','cached history');
    if(role==='Admin'){
        await go('/deposit');
        await wait('document.querySelector(".summary-strip")','offline tab');
        assert.equal(await table(),previous);
    }
    assert.equal(await evaluate('document.querySelector(".cache-note time")?.dateTime'),asOf);
    await evaluate('window.offlineBar=document.querySelector(".connection.down");true');
    await network(false);
    await wait('document.querySelector(".connection.back")','reconnected');
    assert.equal(await evaluate('window.offlineBar===document.querySelector(".connection.back")'),true);
    const start=Date.now();
    await delay(2650);
    assert.equal(await evaluate('!!document.querySelector(".connection.back")'),true);
    await wait('!document.querySelector(".connection")','removed');
    console.log('PASS connection and protected routes',role,Date.now()-start);
    await cmd('Page.reload');
    await wait('document.querySelector(".use-pin")','startup lock');
    assert.equal(await evaluate('document.querySelectorAll(".app-shell[inert] .section-head").length>=4 && !document.querySelector(".bottom-nav a")'),true);
    await wait("document.querySelectorAll('.bottom-nav .locked-link').length==="+(role==='Admin'?4:2),'server verified locked navigation');
    console.log('LOCKED SHELL',role,await evaluate('Math.round(performance.now())'),'ms');
    assert.equal(await evaluate('!!document.querySelector(".app-shell[inert] .dash-panel")&&!document.querySelector("main.page,.summary-strip,.recent-receipts")'),true);
    assert.equal(await evaluate('(()=>{const n=document.querySelector(".compact-lock"),r=n.getBoundingClientRect();return Math.abs(r.width-innerWidth)<1&&r.height<200&&getComputedStyle(n).textAlign==="center"})()'),true);
    await evaluate('document.querySelector(".use-pin").click()');
    await wait('document.querySelector("input[name=pin]")','PIN entry');
    await evaluate('document.querySelector("input[name=pin]").focus()');
    await cmd('Input.insertText',{text:'000000'});
    await evaluate('document.querySelector(".login-card form").requestSubmit()');
    await wait('document.body.innerText.includes("Incorrect M-PIN")','incorrect pin');
    assert.equal(await evaluate('!!document.querySelector("main.page,.route-bar,.summary-strip,.recent-receipts")'),false);
    console.log('PASS denied incorrect PIN',role);
    await evaluate('performance.clearResourceTimings();document.querySelector("input[name=pin]").select()');
    await cmd('Input.insertText',{text:'493681'});
    await evaluate('performance.mark("unlock");document.querySelector(".login-card form").requestSubmit()');
    await wait('document.querySelector(".bottom-nav a[href*=history]")','active navigation');
    const interactive=await evaluate('Math.round(performance.now()-performance.getEntriesByName("unlock").at(-1).startTime)');
    await evaluate('performance.mark("navigate");document.querySelector(".bottom-nav a[href*=history]").click()');
    await wait('document.querySelector(".recent-receipts")','first navigation after unlock');
    console.log('INTERACTIVE',role,interactive,'NAV',await evaluate('Math.round(performance.now()-performance.getEntriesByName("navigate").at(-1).startTime)'));
}
