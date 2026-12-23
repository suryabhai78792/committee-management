import {browser} from './m29Devices.mjs';
import {verifyCalculation} from './calculationReview.mjs';
import {randomUUID} from 'node:crypto';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

export async function review(ctx,p,go){
    const {a,b,api}=ctx;
    const dir=resolve(process.argv[3],'..','gallery');
    mkdirSync(dir,{recursive:true});
    const widths=[320,360,390,768,1280];
    const pages=[];
    await api(a,'messages',{clientMessageId:randomUUID(),body:'Meeting notes are available.'},201);
    await browser({...ctx,scenario:async device=>{
        for(const [role,auth] of [['Admin',a],['Member',b]]){
            const page=await device(auth,true);
            const run=s=>page.evaluate(s);
            const wait=selector=>page.wait('document.querySelector('+JSON.stringify(selector)+')',selector);
            const click=async selector=>{
                await wait(selector);
                await run('document.querySelector('+JSON.stringify(selector)+').click()');
            };
            const settle=()=>run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
            const resize=async width=>{
                await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:width<700});
                await settle();
            };
            const key=async key=>page.cmd('Input.dispatchKeyEvent',{type:'keyDown',key});
            async function capture(name,lang){
                await run('window.scrollTo(0,0)');
                await settle();
                const width=await run('innerWidth');
                const filename=[role,lang,name,width].join('-')+'.png';
                assert.ok(await run('document.documentElement.scrollWidth<=innerWidth+1'),filename+' overflow');
                if(lang==='en')assert.ok(await run('!document.querySelector("[lang=hi]")'),filename+' language');
                const {data}=await page.cmd('Page.captureScreenshot',{captureBeyondViewport:false});
                writeFileSync(resolve(dir,filename),Buffer.from(data,'base64'));
                if(width===390 && ['Receipt','Dashboard'].includes(name) &&
                    await run('document.documentElement.scrollHeight>innerHeight+40')){
                    await run('window.scrollTo(0,document.documentElement.scrollHeight)');
                    await settle();
                    const bottom=await page.cmd('Page.captureScreenshot',{captureBeyondViewport:false});
                    writeFileSync(resolve(dir,filename.replace('-390','-lower-390')),Buffer.from(bottom.data,'base64'));
                    await run('window.scrollTo(0,0)');
                }
            }
            const language=async lang=>{
                await click('[aria-label=Profile]');
                assert.equal(await run('[...document.querySelectorAll(".drawer-link")].some(x=>x.textContent.includes("Settings"))'),role==='Admin');
                await run('(()=>{const s=document.querySelector(".drawer select");s.value="'+lang+'";s.dispatchEvent(new Event("change",{bubbles:true}))})()');
                await click('.drawer [aria-label=Close]');
                await page.cmd('Page.reload',{ignoreCache:true});
                await wait('.welcome');
                await page.wait('!!document.querySelector(".bottom-nav [lang=hi]")==='+(lang==='both'),'persisted language');
            };
            pages.push({page,role,capture,language,wait,click,run});
            for(const lang of ['both','en']){
                await language(lang);
                const admin=role==='Admin';
                assert.deepEqual(await run('[...document.querySelectorAll(".bottom-nav a")].map(a=>a.pathname)'),
                    admin?['/','/deposit','/members','/history']:['/','/history']);
                assert.equal(await run('document.querySelectorAll(".category").length'),admin?4:6);
                if(admin)await click('.daily button');
                const groups=['received','capital','minusLoan'];
                if(admin)groups.unshift('today');
                for(const w of widths){
                    await resize(w);
                    await verifyCalculation(page,[role,lang,'home',w].join('-'),groups,lang,w===390);
                    await capture('Dashboard',lang);
                }
                await resize(390);
                await run('document.querySelectorAll(".category button.section-head[aria-expanded=true]").forEach(b=>b.click())');
                await page.wait('!document.querySelector(".category .card-content")','collapsed cards');
                await capture('Collapsed',lang);
                await run('document.querySelector(".ad-face").focus()');
                await key('ArrowRight');
                await wait('.piggy');
                await capture('Piggy',lang);
                await key('ArrowUp');
                await wait('[data-open=false]');
                await capture('Ribbon',lang);
                await key('ArrowDown');
                for(const report of ['finance','loans']){
                    await go(page,'/?report='+report);
                    await wait('.financial-table tbody a');
                    for(const w of widths){
                        await resize(w);
                        await verifyCalculation(page,[role,lang,report,w].join('-'),[report==='finance'?'received':'remaining'],lang,w===390);
                    }
                    await resize(390);
                    await capture(report,lang);
                    await run('document.querySelectorAll(".financial-table tbody a")['+p%12+'].click()');
                    await page.wait('document.querySelector(".financial-table tbody")&&!document.querySelector(".financial-table tbody a")','drilldown');
                    await verifyCalculation(page,[role,lang,report,'details'].join('-'),report==='finance'?[]:['remaining'],lang,true);
                    await capture(report+'-details',lang);
                    await run('history.back()');
                    await wait('.financial-table tbody a');
                }
                await click('.bottom-nav a[href="/history"]');
                await wait('.open-receipt');
                await capture('History',lang);
                await click('.open-receipt');
                await wait('.payment .calculation');
                await capture('Receipt',lang);
                assert.equal(await run('new URLSearchParams(location.search).get("period")'),
                    Math.floor(p/12)+'-'+String(p%12+1).padStart(2,'0'));
                await page.cmd('Page.reload',{ignoreCache:true});
                await wait('.payment .calculation');
                await run('history.back()');
                await wait('.open-receipt');
                if(admin){
                    await click('.bottom-nav a[href="/deposit"]');
                    await page.wait('document.querySelector(".page-title + button:enabled")','deposit enabled');
                    await click('.page-title + button');
                    await wait('.calculation');
                    await capture('Deposit',lang);
                    await click('.bottom-nav a[href="/members"]');
                    await wait('.member-row');
                    await capture('Members',lang);
                    await click('.page-title button');
                    await wait('.modal');
                    await capture('New-member',lang);
                    await key('Escape');
                    await page.wait('!document.querySelector(".modal")','modal dismissed');
                }else{
                    for(const path of ['/settings','/activity','/deposit','/members']){
                        await go(page,path);
                        await page.wait('location.pathname==="/" && !!document.querySelector(".welcome")','member guard '+path);
                    }
                }
                await go(page,'/messages');
                await wait('.bubble');
                for(const w of widths){await resize(w);await capture('Messages',lang)}
                await resize(390);
                await click('[aria-label="Back to Home"]');
                await wait('.welcome');
                await click('[aria-label=Profile]');
                await capture('Drawer',lang);
                await click('.drawer [aria-label=Close]');
                console.log('PASS',role,lang,'navigation, guards, languages, five widths, reports, History, receipt and messaging');
            }
        }
        await api(a,'bulletins/committee',{title:'Committee update',body:'Please review the monthly report.',operation:randomUUID()},201);
        for(const {page,role,capture,language,wait,click} of pages){
            await page.cmd('Page.bringToFront');
            for(const lang of ['both','en']){
                await language(lang);
                if(role==='Member')await wait('.dash-notice');
                await capture(role==='Member'?'Notification':'Committee',lang);
            }
        }
        const admin=pages[0];
        await api(a,'committees',{name:'Second committee',duration:1},201);
        for(const lang of ['both','en']){
            await admin.language(lang);
            await admin.wait('select[aria-label=Committee]');
            await admin.capture('Selection',lang);
        }
        for(const {page} of pages)assert.equal(page.exceptions(),0,'uncaught exception or console error');
        console.log('PASS notification, committee selection, no critical browser errors');
    }});
}
