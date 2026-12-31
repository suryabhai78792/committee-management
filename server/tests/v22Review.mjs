import assert from 'node:assert/strict';
import {browser} from './m29Devices.mjs';
import {writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {Committee,User} from '../models/index.js';
import {period} from '../controllers/accounting.js';

export async function verify(ctx){
    const out=name=>resolve(process.argv[3],'..',name);
    return browser({...ctx,scenario:async device=>{
        const guest=await device(null,true);
        await guest.wait('document.querySelector(".login-card a")','login recovery link');
        assert.deepEqual(await guest.evaluate(`[document.querySelector('.login-card h1').innerText,
            document.querySelectorAll('.login-card p').length,document.querySelectorAll('.login-card input').length,
            document.querySelector('.login-card a').pathname]`),['Committee Management',0,2,'/forgot-password']);
        await guest.evaluate('document.querySelector(".login-card a").click()');
        await guest.wait('location.pathname==="/forgot-password"&&document.querySelector("input[type=email]")','recovery page');
        assert.equal(await guest.evaluate('!!document.querySelector("details,input[type=password]")'),false);
        console.log('PASS login and recovery route');
        const source=readFileSync(new URL('../../client/src/services/reportFiles.js',import.meta.url),'utf8');
        for(const format of ['workbook','pdfReport']){
            const data=await guest.evaluate('(async()=>{'+source.replaceAll('export ','')+
                '\nconst blob=await '+format+'(Array.from({length:83},(_,i)=>[1,2026,"सीमा & टेस्ट",100,20,2,122,122,0,0,"reference "+i]),"both");return new Promise(r=>{let reader=new FileReader();reader.onload=()=>r(reader.result.split(",")[1]);reader.readAsDataURL(blob)})})()');
            const file=Buffer.from(data,'base64');
            if(format==='workbook'){
                assert.equal(file.readUInt32LE(),0x04034b50);
                assert.ok(file.includes(Buffer.from('सीमा &amp; टेस्ट')));
                writeFileSync(out('sample.xlsx'),file);
            }else{
                assert.ok(file.toString('ascii',0,5)==='%PDF-');
                const pdf=file.toString('latin1');
                assert.ok((pdf.match(/\/Type \/Page /g)||[]).length>=3);
                assert.equal(pdf.slice(Number(pdf.match(/startxref\n(\d+)/)[1])).slice(0,4),'xref');
                writeFileSync(out('sample.pdf'),file);
                const start=pdf.indexOf('stream\n')+7;
                writeFileSync(out('sheet.jpg'),file.subarray(start,pdf.indexOf('\nendstream',start)));
            }
        }
        console.log('PASS 83-row workbook and multipage PDF');
        const {a,b,api,member,group}=ctx;
        const p=period(new Date()),start=p-2;
        await Committee.updateOne({_id:group.id},{$set:{duration:1,startedAt:new Date(Date.UTC(Math.floor(start/12),start%12,5)),
            dueDay:5,financeRevision:0,electorateVersion:0,openingCash:0,liabilities:0,policies:[{from:start,rate:2,daily:10}]}});
        await User.updateOne({_id:member.id},{$set:{monthlyInstallment:125}});
        if(process.argv.includes('--v18-receipts')){
            const second=await ctx.account('receiptfixture',group._id);
            await User.updateOne({_id:second.id},{$set:{monthlyInstallment:125}});
            for(const target of [member,second]){
                const {bill}=await api(a,'loans/overview?member='+target.id);
                await api(a,'deposits',{operationId:randomUUID(),member:target.id,period:p,day:bill.day,
                    minimum:bill.minimum,principal:bill.principal,actual:bill.minimum});
            }
            for(const auth of [a,b]){
                const {evaluate,wait,network}=await device(auth,true);
                await wait('document.querySelector(".dash-panel")','home');
                await evaluate('document.querySelector(".bottom-nav a[href=\\"/history\\"]").click()');
                const count=auth===a?2:1;
                await wait('document.querySelectorAll(".recent-receipts .open-receipt").length==='+count,'scoped receipt rows');
                assert.deepEqual(await evaluate('[document.querySelectorAll(".recent-receipts").length,document.querySelectorAll(".open-receipt.card").length]'),[1,0]);
                await network(true);
                await wait('document.querySelector(".cache-note")','offline');
                await evaluate('document.querySelector(".open-receipt").click()');
                await wait('location.search.includes("receipt=")&&document.querySelector("main.page .stack button")','open receipt');
                await evaluate('document.querySelector("main.page .stack button").click()');
                await wait('document.querySelectorAll(".recent-receipts .open-receipt").length==='+count,'offline return');
                await network(false);
                console.log('PASS single box, scoped rows, offline detail and return',auth.user.role,count);
            }
            return;
        }
        if(process.argv.includes('--fast')){
            const {review,sync}=await import('./fastReview.mjs');
            if(!process.argv.includes('--baseline')&&!process.argv.includes('--timing-only'))await sync(ctx);
            for(const auth of [a,b])await review(await device(auth,true),auth.user.role);
            return;
        }
        if(process.argv.includes('--v17')){
            const {review}=await import('./v17Review.mjs');
            for(const auth of [a,b])await review(await device(auth,true),auth.user.role,out);
            return;
        }
        if(process.argv.includes('--v16')){
            const {review}=await import('./v16Review.mjs');
            await User.create({committee:group.id,role:'Member',active:false,name:'Former',
                username:'inactive-'+randomUUID(),password:'disabled'});
            for(const auth of [a,b])await review(await device(auth,true),auth.user.role,out);
            return;
        }
        for(const auth of [a,b]){
            const page=await device(auth,true);
            await page.wait('document.querySelector(".dash-panel .ad-face")','animated slides');
            if(process.argv.includes('--uir14')){
                // Exercise the WebView layout effect as well as CSS, before the clock mounts.
                await page.evaluate('window.Capacitor={getPlatform:()=>"android",isNativePlatform:()=>true};true');
                await page.cmd('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (Linux; Android 14; Test; wv) AppleWebKit/537.36 Version/4.0 Chrome/132.0 Mobile Safari/537.36'});
                await page.evaluate('document.querySelector(".bottom-nav a[href=\\\"/history\\\"]").click()');
                await page.wait('!document.querySelector(".topbar")','leave Home');
                await page.evaluate('document.querySelector(".bottom-nav a").click()');
                await page.wait('document.querySelector(".dash-panel .ad-face")&&document.querySelector(".mobile-time")?.dataset.platform==="android"','WebView clock');
            }
            const read=()=>page.evaluate(`(()=>{
                const el=s=>document.querySelector(s),rect=s=>{const {x,y,width,height}=el(s).getBoundingClientRect();return [x,y,width,height]};
                return {box:rect('.dash-panel'),avatar:rect('.topline .msg-avatar'),bell:rect('.topline button:last-child'),
                    opacity:+getComputedStyle(el('.mobile-time')).opacity,theme:el('meta[name=theme-color]').content,
                    ad:el('.ad-face').ariaLabel,overflow:document.documentElement.scrollWidth>innerWidth}
            })()`);
            const scroll=async n=>page.evaluate('new Promise(done=>{scrollTo(0,'+n+');requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))})');
            for(const width of [320,360,390,412,768,1280]){
                await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:840,deviceScaleFactor:1,mobile:true});
                await scroll(0);
                const first=await read();
                assert.equal(first.overflow,false);
                if(process.argv.includes('--uir14')){
                    await page.wait('document.querySelector(".monthly-deposits")','posted monthly summary');
                    assert.deepEqual(await page.evaluate('[...document.querySelector(".monthly-deposits").rows].map(r=>r.cells.length)'),[8,8]);
                    await page.evaluate('document.querySelector("[aria-label=Profile]").click()');
                    await page.wait('document.querySelector(".universal-profile")','profile');
                    const measured=await page.evaluate('document.querySelector(".universal-profile").getBoundingClientRect().width');
                    assert.ok(Math.abs(measured-(width<768?width:330))<1,String(measured));
                    await page.evaluate('document.querySelector(".drawer-overlay").click()');
                    await page.wait('!document.querySelector(".universal-profile")','outside close');
                }
                if(width>=768)continue;
                assert.deepEqual(first.box.slice(0,3),[0,0,width]);
                const metrics=await page.evaluate(`(()=>{
                    const bar=document.querySelector('.topbar'),clock=bar.querySelector('.mobile-time');
                    return [bar.offsetHeight,clock.firstElementChild.getBoundingClientRect().right,
                        [...clock.children].every(el=>el.scrollWidth<=el.clientWidth+1)]
                })()`);
                assert.ok(Math.abs(metrics[0]-width*166/1080)<1);
                assert.ok(Math.abs(metrics[1]-width*583/1080)<2);
                assert.equal(metrics[2],true);
                if(process.argv.includes('--uir14')){
                    const gaps=await page.evaluate(`(()=>{
                        const clock=document.querySelector('.mobile-time'),date=clock.firstElementChild;
                        const bounds=node=>{
                            const range=document.createRange();
                            range.selectNodeContents(node);
                            return range.getBoundingClientRect();
                        };
                        const edge=date.getBoundingClientRect().right;
                        const result=[edge-parseFloat(getComputedStyle(date).borderRightWidth)-bounds(date).right,
                            bounds(clock.lastElementChild).left-edge];
                        return result;
                    })()`);
                    console.log('Android UA emulation',width,gaps);
                    assert.ok(Math.min(...gaps)>0&&Math.abs(gaps[0]-gaps[1])<.1);
                }
                assert.ok(Math.abs(first.avatar[2]-width*101/1080)<1);
                assert.equal(first.opacity,0);
                const frame=async()=>page.evaluate(`(()=>{
                    const el=s=>document.querySelector(s),css=s=>getComputedStyle(el(s));
                    const ctx=document.createElement('canvas').getContext('2d');
                    function rgb(color){ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data]}
                    const bar=el('.topbar'),panel=el('.dash-panel');
                    const distance=panel.getBoundingClientRect().height-bar.getBoundingClientRect().height;
                    return {distance,y:scrollY,progress:+css('.mobile-time').opacity,art:+css('.ad-face').opacity,
                        bell:rgb(css('.topline button:last-child svg').color),base:rgb(css('.topline button:last-child').color),
                        white:rgb(css('.dashboard-white').backgroundColor).map((v,i)=>i===3?v*css('.dashboard-white').opacity:v),
                        avatar:css('.topline .msg-avatar').backgroundColor,
                        avatarY:el('.topline .msg-avatar').getBoundingClientRect().top,
                        clear:['.topline','.topbar'].every(s=>rgb(css(s).backgroundColor)[3]===0),
                        clock:['.date-label','.mobile-time b'].every(s=>el(s).closest('.mobile-time')&&css(s).opacity==='1'),
                        borders:[css('.topbar').borderTopWidth,css('.topbar').borderBottomWidth,css('.date-label').borderRightWidth],
                        dashboard:el('.page>.stack').getBoundingClientRect().top,
                        cover:css('.dash-panel').overflow,
                        bounds:[bar,panel,el('.ad-face')].map(node=>{
                            const {top,left,right,bottom}=node.getBoundingClientRect();
                            return [top,left,right,bottom];
                        }),
                        layers:[css('.dash-panel').zIndex,css('.page>.stack').zIndex],
                        edges:['.app-shell','.topbar','.topline','.dash-panel','.ad-face'].map(s=>{
                            const c=css(s);return [s,c.borderTopWidth,c.borderBottomWidth,c.boxShadow,c.outlineWidth]
                        }),
                        pseudo:['.topbar','.topline'].every(s=>['::before','::after'].every(p=>getComputedStyle(el(s),p).content==='none')),
                        promo:!!el('.ad-book')&&!el('.coin-pile,.ad-scene i')&&!document.getAnimations().some(a=>a.animationName==='dash-fall'),
                        artTop:el('.ad-scene').getBoundingClientRect().top,clip:css('.ad-motion').clipPath,
                        motion:el('.ad-motion').getBoundingClientRect().top,bar:bar.getBoundingClientRect().bottom}
                })()`);
                await page.evaluate('new Promise(done=>setTimeout(()=>done(true),260))');
                const base=await frame(),samples=[];
                assert.deepEqual(base.borders,['0px','0px','1px']);
                assert.equal(base.artTop,0);
                assert.ok(base.motion>=base.bar-.1);
                function verifySample(sample){
                    assert.ok(sample.clear&&sample.clock);
                    assert.equal(sample.avatarY,base.avatarY);
                    const p=Math.min(1,Math.max(0,2*sample.y/sample.distance-1));
                    for(const [node,...edges] of sample.edges)assert.deepEqual(edges,['0px','0px','none','0px'],node+' '+JSON.stringify(edges));
                    assert.ok(sample.pseudo&&sample.promo,'pseudo '+sample.pseudo+' artwork '+sample.promo);
                    assert.deepEqual(sample.layers,['0','1']);
                    assert.equal(sample.cover,'hidden');
                    assert.deepEqual(sample.bounds[0].slice(0,3),[0,0,width]);
                    if(p<1)for(const [top,left,right,bottom] of sample.bounds.slice(1)){
                        assert.ok(top<=0&&left===0&&right===width&&bottom>=sample.bar-.01);
                    }
                    if(p>0)assert.deepEqual(sample.white.slice(0,3),[255,255,255]);
                    const dy=base.dashboard-sample.dashboard;
                    assert.ok(Math.abs(dy-sample.y)<.05);
                    if(dy<=sample.distance+.01)assert.ok(Math.abs(base.artTop-sample.artTop-dy/2)<.05,JSON.stringify(sample));
                    assert.ok(Math.abs(sample.progress-p)<.002&&Math.abs(sample.art-1)<.002,JSON.stringify(sample));
                    assert.ok(Math.abs(sample.white[3]-255*p)<2);
                    assert.equal(sample.avatar,base.avatar);
                    sample.base.forEach((v,i)=>assert.ok(Math.abs(sample.bell[i]-(255+(v-255)*p))<=1,JSON.stringify(sample)));
                }
                for(const offset of [20,50,100,200]){
                    await scroll(offset);
                    const sample=await frame();
                    verifySample(sample);
                    assert.equal(sample.y,offset);
                    assert.equal(base.artTop-sample.artTop,offset/2);
                    samples.push(sample);
                }
                for(const pct of [0,.25,.5,.6,.75,.9,1,.9,.75,.6,.5,.25,0]){
                    await scroll(Math.ceil(base.distance*pct));
                    const sample=await frame();
                    verifySample(sample);samples.push(sample);
                    if(samples.length<=11){
                        const shot=await page.cmd('Page.captureScreenshot',{clip:{x:0,y:sample.y,width,height:360,scale:1}});
                        writeFileSync(out('overlay-'+auth.user.role+'-'+width+'-'+pct*100+'.png'),Buffer.from(shot.data,'base64'));
                    }
                }
                writeFileSync(out('frames-'+auth.user.role+'-'+width+'.json'),JSON.stringify(samples));
                if(width===320){
                    const zero=await page.evaluate(`new Promise(done=>{
                        const panel=document.querySelector('.dash-panel');
                        panel.style.height='0px';
                        requestAnimationFrame(()=>requestAnimationFrame(()=>{
                            const opacity=getComputedStyle(document.querySelector('.mobile-time')).opacity;
                            panel.style.removeProperty('height');
                            requestAnimationFrame(()=>requestAnimationFrame(()=>done(opacity)));
                        }));
                    })`);
                    assert.equal(zero,'1');
                }
                if(width===390){
                    await page.cmd('Performance.enable');
                    const counters=async()=>Object.fromEntries((await page.cmd('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
                    const profiling=process.argv.includes('--scroll-profile');
                    if(profiling)await page.profile(true);
                    const before=await counters();
                    const timing=await page.evaluate(`new Promise(done=>{
                        const frames=[],positions=[],long=[],start=performance.now(),initial=window.commits;
                        const observer=new PerformanceObserver(list=>long.push(...list.getEntries().map(e=>e.duration)));
                        observer.observe({entryTypes:['longtask']});
                        function step(t){
                            frames.push(t);
                            positions.push([scrollY,document.querySelector('.ad-scene').getBoundingClientRect().top]);
                            scrollTo(0,Math.round(101*(1-Math.cos(frames.length*Math.PI/24))));
                            if(frames.length<144)return requestAnimationFrame(step);
                            observer.disconnect();
                            done({frames,positions,long,initial,commits:window.commits-initial,elapsed:performance.now()-start});
                        }
                        requestAnimationFrame(step);
                    })`);
                    const after=await counters();
                    if(profiling)timing.trace=await page.profile(false);
                    for(const key of ['LayoutCount','RecalcStyleCount','ScriptDuration','TaskDuration','LayoutDuration'])
                        timing[key]=after[key]-before[key];
                    writeFileSync(out('performance-'+auth.user.role+'.json'),JSON.stringify(timing));
                    for(const [y,top] of timing.positions)assert.ok(Math.abs(y/2+top)<.05,JSON.stringify({y,top}));
                    const drag=(type,y)=>page.cmd('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:164,y}]:[]});
                    await drag('touchStart',215);
                    for(const y of [195,165,140,115]){
                        await drag('touchMove',y);
                        await new Promise(r=>setTimeout(r,90));
                        verifySample(await frame());
                    }
                    const held=await frame();
                    assert.ok(held.y>0);
                    await new Promise(r=>setTimeout(r,160));
                    assert.equal((await frame()).y,held.y);
                    await drag('touchMove',175);
                    await page.wait('scrollY<'+held.y,'immediate reverse');
                    verifySample(await frame());
                    await drag('touchEnd');
                    await new Promise(r=>setTimeout(r,500));
                    await scroll(0);
                    await page.evaluate(`window.trace=[];window.lifted=false;
                        window.addEventListener('touchend',()=>{window.lifted=true},{once:true});
                        // Sample after scroll timeline updates, before each frame is painted.
                        window.addEventListener('scroll',()=>requestAnimationFrame(()=>{
                            window.trace.push([scrollY,window.lifted,+getComputedStyle(document.querySelector('.mobile-time')).opacity,
                                document.querySelector('.ad-scene').getBoundingClientRect().top,
                                document.querySelector('.page>.stack').getBoundingClientRect().top]);
                        }),{passive:true});true`);
                    // Give the compositor real finger timestamps even on a loaded test host.
                    const t=Date.now()/1000-.08;
                    for(const [i,y] of [226,206,176,141,106,0].entries()){
                        await page.cmd('Input.dispatchTouchEvent',{type:!i?'touchStart':y?'touchMove':'touchEnd',
                            timestamp:t+i*.012,touchPoints:y?[{x:164,y}]:[]});
                    }
                    await page.wait('scrollY>0','fast swipe');
                    const released=await frame();
                    await new Promise(r=>setTimeout(r,400));
                    const coast=await frame();
                    verifySample(coast);
                    const trace=await page.evaluate('window.trace');
                    writeFileSync(out('momentum-'+auth.user.role+'.json'),JSON.stringify(trace));
                    for(const [y,,opacity,top,dashboard] of trace){
                        assert.ok(Math.abs(Math.min(1,Math.max(0,2*y/base.distance-1))-opacity)<.003);
                        if(y<=base.distance)assert.ok(Math.abs((base.dashboard-dashboard)/2+top)<.05);
                    }
                    console.log('Post-release scroll samples',trace.filter(row=>row[1]).length);
                    console.log('Native release and coast offsets',released.y,coast.y);
                    await scroll(0);
                    assert.equal((await read()).ad,first.ad);
                    if(auth===a){
                        writeFileSync(out('expanded.png'),Buffer.from((await page.cmd('Page.captureScreenshot')).data,'base64'));
                        await drag('touchStart',155);
                        await new Promise(r=>setTimeout(r,8300));
                        assert.equal((await read()).ad,first.ad);
                        await drag('touchEnd');
                        await page.evaluate('document.activeElement.blur()');
                        await page.wait('document.querySelector(".ad-face").ariaLabel!=='+JSON.stringify(first.ad),'automatic rotation');
                        await page.evaluate('new Promise(done=>setTimeout(()=>done(true),280))');
                        writeFileSync(out('rotated.png'),Buffer.from((await page.cmd('Page.captureScreenshot')).data,'base64'));
                        assert.notEqual((await read()).theme,first.theme);
                        await page.evaluate('document.querySelector(".ad-face").dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowLeft",bubbles:true}))');
                        await page.wait('document.querySelector(".ad-face").ariaLabel==='+JSON.stringify(first.ad),'manual selection');
                    }
                }
                for(const [x,type] of [[265,'touchStart'],[140,'touchMove'],[60,'touchMove'],[0,'touchEnd']])
                    await page.cmd('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:132}]:[]});
                const changed=await read();
                assert.notEqual(first.ad,changed.ad);
                assert.notEqual(first.theme,changed.theme);
                await scroll(150);
                const mid=await read();
                assert.ok(mid.opacity>0&&mid.opacity<1);
                await scroll(250);
                const end=await read();
                assert.equal(end.theme,'#ffffff');
                assert.equal(end.opacity,1);
                writeFileSync(out('header-'+auth.user.role+'-'+width+'.png'),Buffer.from((await page.cmd('Page.captureScreenshot',{clip:{x:0,y:250,width,height:metrics[0],scale:1}})).data,'base64'));
                await scroll(0);
                for(const state of [mid,end,await read()]){
                    assert.deepEqual(state.avatar,first.avatar);
                    assert.deepEqual(state.bell,first.bell);
                    assert.equal(state.ad,changed.ad);
                }
                assert.equal((await read()).opacity,0);
            }
            console.log('PASS',auth.user.role,'six widths, swipe, reverse scroll, icons and theme');
            if(auth===a){
                const sizes=await page.evaluate(`(()=>{
                  const size=s=>getComputedStyle(document.querySelector(s)).fontSize;
                  const heading=size('.daily .section-head strong');
                  document.querySelector('.daily button').click();
                  return new Promise(resolve=>requestAnimationFrame(()=>resolve([heading,...['.subtotal .sub','.subtotal .value','.metric:last-child b','.metric:first-child b'].map(s=>size('.daily '+s))])));
                })()`);
                assert.deepEqual(sizes.slice(1,4),Array(3).fill(sizes[0]));
                assert.equal(sizes[4],'14px');
                console.log('PASS daily amounts',sizes);
            }
            if(process.argv.includes('--uir14')){
                await page.evaluate('document.querySelector(".topline button:last-child").click()');
                await page.wait('document.querySelector("a[aria-label=Messages]")','notifications');
                await page.evaluate('document.querySelector("a[aria-label=Messages]").click()');
                await page.wait('location.pathname==="/messages"','messages');
                await page.evaluate('history.back()');
                await page.wait('location.pathname==="/notifications"','back to notifications');
                assert.equal(await page.evaluate('!!document.querySelector(".topbar")'),false);
                await page.evaluate('document.querySelector(".bottom-nav a").click()');
                await page.wait('document.querySelector("[aria-label=Profile]")','back to Home');
                await page.evaluate('document.querySelector("[aria-label=Profile]").click()');
                await page.wait('document.querySelector(".drawer-link")','drawer');
                await page.evaluate('[...document.querySelectorAll(".drawer-link")].find(el=>el.innerText.includes("Settings")).click()');
                const menu='[...document.querySelectorAll(".settings-page nav a")].map(a=>a.innerText.split("\\n")[0])';
                await page.wait('document.querySelector(".settings-page nav")','settings');
                assert.equal(await page.evaluate('document.querySelectorAll(".settings-page nav").length'),3);
                const admin=auth===a;
                const groups=[
                    ['Switch Account','Set / Change MPIN','Active Devices',...(admin?['Subscription & Member Quota']:[])],
                    admin?['Switch Committee','Change Committee Name','Set Daily Fine','Set Loan Interest Rate','Committee Information']:
                        ['Switch Committee','Committee Information','Interest & Fine Rules'],
                    ['Language','Help & Support','Privacy Policy','About Application']
                ];
                assert.deepEqual(await page.evaluate(menu),groups.flat());
                for(const index of groups.keys()){
                    await page.evaluate('document.querySelectorAll(".settings-page nav")['+index+'].querySelector("a").click()');
                    await page.wait('location.pathname.startsWith("/settings/") && document.querySelector(".route-bar [aria-label=Back]") && document.querySelector(".settings-page h2").textContent!=="Settings"','leaf');
                    await page.evaluate('document.querySelector(".route-bar [aria-label=Back]").click()');
                    await page.wait('location.pathname==="/settings"','back');
                }
                console.log('PASS notifications, messaging link, Settings allowlists',auth.user.role);
            }
        }
        for(const paid of [false,true]){
            if(paid){
                const {bill}=await api(a,'loans/overview?member='+member.id);
                await api(a,'deposits',{operationId:randomUUID(),member:member.id,period:p,day:bill.day,
                    minimum:bill.minimum,principal:bill.principal,actual:bill.minimum});
                for(const account of [a,b]){
                    const {records}=await api(account,'downloads/records');
                    assert.equal(records.length,1);
                    assert.equal(records[0].length,11);
                    assert.equal(Number(records[0][7]),Number(bill.minimum));
                }
            }
            const dashboard=(await api(b,'summary')).dashboard;
            if(process.argv.includes('--uir14')){
                assert.equal(dashboard.monthlyCollection.members,paid?'1/1':'0/1');
                assert.deepEqual(dashboard.monthlyCollection,(await api(a,'summary')).dashboard.monthlyCollection);
                if(paid)assert.ok((await api(b,'bulletins?history=1')).items.some(n=>n.title==='Deposit confirmed'));
            }
            const info=dashboard.member;
            assert.equal(info.status==='Paid',paid);
            const page=await device(await ctx.login(member),true);
            await page.wait('document.querySelector(".next-installment button")','installment');
            await page.evaluate('document.querySelector(".next-installment button").click()');
            await page.wait('document.querySelector(".next-installment time")','payment date');
            const card=await page.evaluate(`(()=>{const c=document.querySelector('.next-installment');
                return [c.querySelector('time').dateTime,c.querySelectorAll('button').length,!!c.querySelector('[role=status]'),c.innerText]})()`);
            assert.deepEqual(card.slice(0,3),[info.dueAt,1,false]);
            await page.evaluate('document.querySelector(".member-details button").click()');
            const lines=await page.evaluate(`(()=>{
                const style=e=>{const s=getComputedStyle(e);return [s.borderBottom,s.paddingTop,s.paddingBottom,e.getBoundingClientRect().left,e.getBoundingClientRect().right]};
                const rows=[...document.querySelectorAll('.next-installment .calculation > .bill-row')];
                return [style(document.querySelector('.member-details .metric')),rows.slice(0,-1).map(style),
                    getComputedStyle(rows.at(-1)).borderBottomWidth,getComputedStyle(document.querySelector('.next-installment .card-content')).borderTopWidth]
            })()`);
            assert.ok(lines[1].length>=3);
            for(const row of lines[1])assert.deepEqual(row,lines[0]);
            assert.deepEqual(lines.slice(2),['0px','0px']);
            assert.doesNotMatch(card[3],/Current month paid|Payable Amount Details|भुगतान हो चुका/i);
            console.log('PASS installment',info.status,'date and no redundant status');
        }
    }});
}
