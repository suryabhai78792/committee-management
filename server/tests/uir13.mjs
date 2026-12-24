import {browser} from './m29Devices.mjs';
import {writeFileSync} from 'node:fs';
import {resolve,basename} from 'node:path';
import assert from 'node:assert/strict';

export async function compare(ctx,go){
    const dir=resolve(process.argv[3],'..'),version=basename(process.argv[3]);
    const screens=['Home','Profile','Deposit','Input','Messaging','Login'];
    const versions=['original','current','after'];
    const file=(v,s)=>v+'-'+s+'.png';
    writeFileSync(resolve(dir,'index.html'),`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
        <title>UIR.13 · Chrome</title><style>body{font:16px system-ui;background:#f2eff9;color:#282047;margin:3vw}
        section{display:flex;gap:2%;overflow:auto}a{flex:1;min-width:280px}img{width:100%;display:block;margin-top:1rem}</style>
        <h1>UIR.13 · Chrome · 390px</h1><p>Synthetic Admin · isolated loopback · historical clients use the current API</p>
        ${screens.map(s=>'<h2>'+s+'</h2><section>'+versions.map((v,i)=>'<a href="'+file(v,s)+'">'+['Original b4b79b9','Current 0d073bb','UIR.13'][i]+'<img loading="lazy" src="'+file(v,s)+'"></a>').join('')+'</section>').join('')}`);
    await browser({...ctx,scenario:async device=>{
        const page=await device(ctx.a,true);
        const shot=async (name,selector)=>{
            await page.wait('document.querySelector('+JSON.stringify(selector)+')',name);
            await page.evaluate('document.fonts.ready.then(()=>new Promise(r=>setTimeout(()=>r(true),500)))');
            const {data}=await page.cmd('Page.captureScreenshot',{format:'png'});
            writeFileSync(resolve(dir,file(['original','current'].includes(version)?version:'after',name)),Buffer.from(data,'base64'));
            console.log('PASS',version,name);
        };
        await shot('Home','.welcome');
        await page.evaluate('document.querySelector(".topline button").click()');
        await shot('Profile','.drawer');
        await page.evaluate('document.querySelector(".drawer button").click()');
        await go(page,'/deposit');
        await shot('Deposit','.page-title');
        if(!['original','current'].includes(version)){
            await page.wait('document.querySelector(".month-bar")','register');
            for(const width of [320,360,390,768,1280]){
                await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:844,mobile:width<700,deviceScaleFactor:1});
                assert.ok(await page.evaluate('document.documentElement.scrollWidth<=innerWidth && document.querySelector(".local-clock").scrollWidth<=document.querySelector(".topline").clientWidth-44'),String(width));
            }
            await page.cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,mobile:true,deviceScaleFactor:2});
            const month=()=>page.evaluate('document.querySelector(".month-bar b").textContent');
            const first=await month();
            for(const direction of ['Previous','Next']){
                await page.evaluate(`document.querySelector('[aria-label="${direction} month"]').click()`);
                assert.equal(await month()===first,direction==='Next');
            }
        }
        await go(page,'/messages');
        await shot('Messaging','.chat');
        if(!['original','current'].includes(version)){
            assert.equal(await page.evaluate('document.querySelector(".chat-compose input").placeholder'),'Type message...');
        }
        await page.evaluate('localStorage.removeItem("committee_token")');
        await page.cmd('Page.navigate',{url:ctx.origin+'/login'});
        await shot('Login','.login-card');
        await page.evaluate('document.querySelector(".login-card input").focus()');
        await shot('Input','.login-card input:focus');
        await page.close();
    }});
}
