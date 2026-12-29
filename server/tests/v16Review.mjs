import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';

export async function review(page,role,out){
    const before=process.argv.includes('--baseline');
    const {cmd,evaluate:read,wait}=page;
    const frames=()=>read('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
    async function go(path){
        await read('history.pushState({},"",'+JSON.stringify(path)+');dispatchEvent(new PopStateEvent("popstate"));scrollTo(0,0)');
        await frames();
    }
    async function shot(name){
        const {data}=await cmd('Page.captureScreenshot',{format:'png'});
        writeFileSync(out(role+'-'+name+'.png'),Buffer.from(data,'base64'));
    }
    const rows=[];
    await wait('document.querySelector(".dash-panel")','Home');
    await cmd('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (Linux; Android 14; Test; wv) AppleWebKit/537.36 Version/4.0 Chrome/132.0 Mobile Safari/537.36'});
    await read(`(()=>{
        window.Capacitor={getPlatform:()=>'android',isNativePlatform:()=>true};
        const original=Date.prototype.toLocaleDateString;
        Date.prototype.toLocaleDateString=function(locale,options){
            return original.call(options?.weekday==='long'?new Date(2026,8,30,12):this,locale,options);
        };
        const style=document.createElement('style');
        style.textContent='.mobile-time{letter-spacing:.3px}';
        document.head.append(style);
    })()`);
    for(const lang of ['both','en']){
        await go('/settings/application/language');
        await wait('document.querySelector("select[aria-label=Language]")','language page');
        await read('(()=>{const s=document.querySelector("select[aria-label=Language]");s.value="'+lang+'";s.dispatchEvent(new Event("change",{bubbles:true}))})()');
        for(const width of [320,360,390,412]){
            await cmd('Emulation.setDeviceMetricsOverride',{width,height:820,deviceScaleFactor:1,mobile:true});
            await go('/');
            await wait('document.querySelector(".dash-panel .ad-face")','Home restored');
            await read('document.querySelector("[aria-label=Profile]").click()');
            await wait('document.querySelector(".universal-profile")','profile');
            const profile=await read(`(()=>{
                const el=document.querySelector('.universal-profile'),avatar=el.querySelector('.msg-avatar'),name=el.querySelector('.identity b');
                const box=n=>n.getBoundingClientRect(),center=n=>box(n).left+box(n).width/2;
                return [box(el).width,box(avatar).width,center(avatar),center(name),getComputedStyle(name).fontSize,
                    getComputedStyle(name).fontWeight,avatar.innerText,!!el.querySelector('img'),getComputedStyle(document.querySelector('.topbar')).visibility];
            })()`);
            if(width===360)await shot('profile-'+lang);
            if(!before){
                assert.equal(profile[0],width);
                assert.ok(Math.abs(profile[1]-width*214/738)<1);
                assert.ok(profile.slice(2,4).every(x=>Math.abs(x-width/2)<1));
                assert.ok(Math.abs(parseFloat(profile[4])-width*46/738)<1);
                assert.equal(profile[5],'400');
                assert.ok(profile[6]&&!profile[7]);
                assert.equal(profile[8],'hidden');
            }
            await read('document.querySelector(".universal-profile [aria-label=Close]").click()');
            await wait('!document.querySelector(".universal-profile")','close');
            await read('scrollTo(0,300)');
            await frames();
            const gaps=await read(`(()=>{
                const clock=document.querySelector('.mobile-time'),date=clock.firstElementChild,time=clock.lastElementChild;
                const range=n=>{const r=document.createRange();r.selectNodeContents(n);return r.getBoundingClientRect()};
                const a=date.getBoundingClientRect(),b=time.getBoundingClientRect();
                return [a.right-parseFloat(getComputedStyle(date).borderRightWidth)-range(date).right,
                    range(time).left-b.left,range(date).left-a.left,b.right-range(time).right,date.innerText,time.innerText,clock.dataset.platform];
            })()`);
            rows.push({width,lang,profile,gaps});
            console.log(role,lang,width,JSON.stringify(gaps));
            if(!before){
                assert.ok(Math.min(...gaps.slice(0,2))>=3.9&&Math.abs(gaps[0]-gaps[1])<.2);
                assert.ok(Math.min(...gaps.slice(2,4))>=-.1);
                assert.match(gaps[4],/2026/);
                assert.match(gaps[5],/\d+:\d+:\d+ [AP]M/);
            }
            await shot('clock-'+width+'-'+lang);
            await go('/history');
        }
        for(const path of ['/history','/notifications','/settings','/settings/account','/settings/application',
            '/settings/committee','/settings/application/help','/download','/?report=finance','/messages',
            ...(role==='Admin'?['/deposit','/members']:[])]){
            await go(path);
            await wait('location.pathname==="'+path.split('?')[0]+'"','route '+path);
            if(!before){
                assert.equal(await read('!!document.querySelector(".topbar")'),false,path);
                if(path!=='/messages')assert.ok(await read(`(()=>{
                    const main=document.querySelector('main.page');
                    return !!main&&main.offsetTop===0&&!!document.querySelector('.bottom-nav');
                })()`),path);
            }
            if(path==='/history')await shot('history-'+lang);
            if(path==='/members'){
                await wait('document.querySelector(".member-row .status")','member status');
                const states=await read(`[...document.querySelectorAll('.member-row .status')].map(n=>{
                    const s=getComputedStyle(n);
                    return [n.innerText,s.fontSize,s.fontWeight,s.color,s.backgroundColor,s.padding,s.borderRadius,
                        document.querySelector('.page-title .icon-button').disabled];
                })`);
                rows.push({lang,states});
                console.log('Members',JSON.stringify(states));
                await shot('members-'+lang);
                await read('document.querySelector(".page-title .icon-button").click()');
                await frames();
                if(!before){
                    assert.deepEqual(states.map(s=>s[0]).sort(),['Active','Inactive']);
                    assert.equal(states[0].at(-1),false);
                    await wait('document.querySelector(".modal form input")?.type==="tel"','capacity unavailable form');
                    assert.ok(await read('document.querySelector(".modal button.primary").disabled'));
                    await shot('form-'+lang);
                    await read('document.querySelector(".modal").dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))');
                    await wait('!document.querySelector(".modal")','form closed');
                }
            }
        }
    }
    writeFileSync(out(role+'-measurements.json'),JSON.stringify(rows,null,2));
    console.log('Runtime exceptions',page.exceptions());
    assert.equal(page.exceptions(),0);
    await page.close();
}
