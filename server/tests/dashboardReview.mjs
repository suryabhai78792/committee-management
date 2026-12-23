import assert from 'node:assert/strict';
import {browser} from './m29Devices.mjs';

export async function verify(ctx,period,other){
    const {a,b,api}=ctx;
    const read=async(user,p)=>(await api(user,'summary?year='+Math.floor(p/12)+'&month='+(p%12+1))).dashboard.report;
    const admin=await read(a,period),self=await read(b,period),peer=await read(other,period);
    assert.equal(admin.members.length,5);
    assert.equal(self.members.length,1);
    assert.deepEqual(self.loanEvents,admin.loanEvents);
    assert.deepEqual(peer.loanEvents,[]);
    assert.deepEqual(admin.loanEvents.map(e=>[e.kind,e.amount]),[['returned','500.00']]);
    assert.deepEqual((await read(b,period-3)).loanEvents.map(e=>[e.kind,e.amount]),[['issued','10000.00']]);
    assert.deepEqual((await read(other,period-3)).loanEvents,[]);
    console.log('PASS original issue and effective repayment visible only to Admin and borrower');
    await browser({...ctx,scenario:async device=>{
        for(const mobile of [false,true]){
            const page=await device(mobile?b:a,mobile);
            const evaluate=s=>page.evaluate(s);
            const click=selector=>evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
            const layout=async()=>assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true,'viewport overflow');
            const head='document.querySelector(".category:not(.daily) .section-head")';
            await page.cmd('Page.bringToFront');

            if(mobile){
                const {count}=await import('./C11.01.test.js');
                const now=new Date(Date.now()+19800000);
                const current={
                    year:now.getUTCFullYear(),
                    month:now.getUTCMonth()+1
                };

                const expected=[
                    ['committee',{}],
                    ['summary',{}],
                    ['bulletins',{}],
                    ['deposits',current],
                    ['summary',current],
                    ['loans/overview',{}]
                ];

                await page.wait(
                    expected.map(([endpoint,params])=>
                        '('+count(endpoint,params)+')>=1'
                    ).join(' && '),
                    'Member preload completed'
                );

                for(const [endpoint,params] of expected){
                    const actual=await evaluate(count(endpoint,params));
                    console.log('MEMBER API COUNT',endpoint,JSON.stringify(params),actual);
                    assert.equal(actual,1,'Member duplicate request: '+endpoint);
                }

                for(const endpoint of ['members','history']){
                    const actual=await evaluate(count(endpoint));
                    console.log('MEMBER ADMIN-ONLY API COUNT',endpoint,actual);
                    assert.equal(actual,0,'Unexpected Member request: '+endpoint);
                }

                console.log('PASS Member exact preload counts and role isolation');
            }
            console.log('toggle',mobile,await evaluate(head+'.getAttribute("aria-expanded")'));
            assert.equal(await evaluate('document.querySelectorAll(".category:not(.daily) .section-head").length'),mobile?6:3);
            assert.equal(await evaluate('document.querySelectorAll(".category .section-head").length'),mobile?6:4);
            assert.equal(await evaluate('document.querySelectorAll(".daily").length'),mobile?0:1);
            assert.equal(await evaluate('document.querySelectorAll(".next-installment").length'),mobile?1:0);
            async function toggle(){
                if(mobile){
                    const point=await evaluate('(()=>{const el='+head+';el.scrollIntoView({block:"center"});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
                    await page.cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
                    await page.cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
                }else{
                    await evaluate(head+'.focus()');
                    assert.equal(await evaluate('document.activeElement==='+head),true);
                    for(const type of ['rawKeyDown','keyUp'])await page.cmd('Input.dispatchKeyEvent',{type,key:' ',code:'Space',windowsVirtualKeyCode:32});
                }
            }
            for(const open of [false,true]){
                await toggle();
                await page.wait(head+'.getAttribute("aria-expanded")==="'+open+'"','toggle '+open);
            }
            await layout();
            for(const view of ['finance','loans']){
                if(view==='finance'){
                    await page.cmd('Network.enable');
                    await page.cmd('Network.setBlockedURLs',{urls:['*/api/summary?*']});
                }
                await page.wait('document.querySelector('+JSON.stringify('a[href$="?report='+view+'"]')+')','report link '+view);
                await click('a[href$="?report='+view+'"]');
                if(view==='finance'){
                    try{
                        await page.wait('document.querySelectorAll(".financial-table tbody a").length===12','warm cached report');

                        console.log('PASS warm report available with report network blocked');

                        const now=new Date(Date.now()+19800000);
                        const year=now.getUTCFullYear();
                        const month=now.getUTCMonth()+1;
                        const coldMonth=month===1?2:1;

                        const navigate=async(y,m)=>{
                            const url='/?report=finance&year='+y+'&month='+m;
                            await evaluate('history.pushState({},"",'+JSON.stringify(url)+');dispatchEvent(new PopStateEvent("popstate"))');
                        };

                        await navigate(year,coldMonth);

                        await page.wait('document.querySelector(".financial-report [role=alert] button")','cold cache error recovery');

                        await page.cmd('Network.setBlockedURLs',{urls:[]});

                        await click('.financial-report [role=alert] button');

                        await page.wait('document.querySelectorAll(".financial-table tbody a").length===12','cold cache retry success');

                        console.log('PASS cold report error and retry recovery');

                        await navigate(year,month);
                    }finally{
                        await page.cmd('Network.setBlockedURLs',{urls:[]});
                    }
                }
                await page.wait('document.querySelectorAll(".financial-table tbody a").length===12','annual '+view);
                await layout();
                await evaluate('document.querySelectorAll(".financial-table tbody a")['+(period%12)+'].click()');
                await page.wait('document.querySelector(".financial-table tbody") && !document.querySelector(".financial-table tbody a")','detail '+view);
                await layout();
                const rows=await evaluate('document.querySelectorAll(".financial-table tbody tr").length');
                assert.equal(rows,view==='loans'||mobile?1:5);
                if(view==='loans'){
                    assert.ok(await evaluate('document.querySelector(".financial-table").innerText.includes("₹500")'));
                    await evaluate('history.pushState({},"","/?report=transactions&year=2024&month=1");dispatchEvent(new PopStateEvent("popstate"))');
                    await page.wait('document.body.innerText.includes("No loan transactions")','empty');
                }
                await click('.financial-report > a');
                await page.wait('document.querySelector(".financial-table tbody a")','back to year');
                await click('.financial-report > a');
                await page.wait('document.querySelector(".welcome")','home');
            }
            console.log('PASS '+(mobile?'390 touch Member':'1280 keyboard Admin')+' toggles, both monthly reports, detail scope, empty and return');
        }
    }});
}
