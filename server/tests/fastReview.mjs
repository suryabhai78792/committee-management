import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {applyPage} from '../../client/src/services/pageVault.js';
import {User} from '../models/index.js';

export async function sync({origin,a,b,group,member}){
    assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);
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
    if(process.argv.includes('--baseline')||process.argv.includes('--timing-only'))return;
    assert.equal(await evaluate('!!document.querySelector(".connection")'),false);
    const count=await evaluate(`new Promise(resolve=>{
        const req=indexedDB.open('committee-pages-v1');
        req.onsuccess=()=>{const q=req.result.transaction('pages').objectStore('pages').getAll();
          q.onsuccess=()=>resolve(q.result.every(r=>r.vault===1&&r.ciphertext instanceof ArrayBuffer&&!r.data)?q.result.length:0)};
    })`);
    assert.ok(count>0);
    console.log('PASS encrypted pages',role,count);
    await evaluate(`window.original=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.send=function(...args){
        setTimeout(()=>window.original.apply(this,args),650)
    };dispatchEvent(new Event('committee:connected'));true`);
    await wait('document.querySelector(".sync-line")','line');
    const gap=await evaluate(`(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();
        return [r('.sync-line').height,r('.sync-line').top-r('.dash-panel').bottom]})()`);
    assert.deepEqual(gap,[3,0]);
    await evaluate('XMLHttpRequest.prototype.send=window.original;true');
    await wait('!document.querySelector(".sync-line")','settled');
    console.log('PASS loading',role);
    await evaluate('performance.clearResourceTimings();performance.mark("switch-start");true');
    await go('/history');
    await wait('document.querySelector(".recent-receipts")','prepared history');
    await go('/');
    await wait('document.querySelector(".dash-panel")','prepared home');
    console.log('TAB RETURN',role,await evaluate(`(()=>{
        const requests=performance.getEntriesByType('resource').filter(r=>r.name.includes('/api/'));
        return {ms:Math.round(performance.now()-performance.getEntriesByName('switch-start').at(-1).startTime),
            requests:requests.length,bytes:requests.reduce((total,r)=>total+r.transferSize,0)};
    })()`));
    for(const lang of ['both','en']){
        await go('/settings/application/language');
        await wait('document.querySelector("select[aria-label=Language]")','language');
        await evaluate(`(()=>{const s=document.querySelector('select[aria-label=Language]');s.value='${lang}';s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
        for(const width of [320,360,390,412,768,1280]){
            await cmd('Emulation.setDeviceMetricsOverride',{width,height:820,deviceScaleFactor:2,mobile:true});
            await go('/settings');
            await wait('document.querySelectorAll(".settings-page nav").length===3','settings groups');
            assert.deepEqual(await evaluate('[...document.querySelectorAll(".settings-page nav")].map(n=>n.childElementCount)'),role==='Admin'?[4,5,4]:[3,3,4]);
            for(const path of role==='Admin'?['deposit','members','history']:['history']){
                await go('/'+path);
                await wait('document.querySelector(".route-bar h1")?.textContent.toLowerCase()==="'+path+'"',path);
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
    await network(false);
    await wait('document.querySelector(".connection.back")','reconnected');
    const start=Date.now();
    await delay(2650);
    assert.equal(await evaluate('!!document.querySelector(".connection.back")'),true);
    await wait('!document.querySelector(".connection")','removed');
    console.log('PASS connection and protected routes',role,Date.now()-start);
    await cmd('Page.reload');
    await wait('document.querySelector(".use-pin")','startup lock');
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
}
