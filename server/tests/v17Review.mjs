import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';

function measure(){
    const host=document.querySelector('.mobile-time'),date=host.firstElementChild,time=host.lastElementChild;
    function text(node){
        const r=document.createRange();
        r.selectNodeContents(node);
        const rect=r.getBoundingClientRect(),css=getComputedStyle(node);
        return {value:node.textContent,x:rect.left,end:rect.right,width:rect.width,font:css.fontSize,
            weight:css.fontWeight,line:css.lineHeight,family:css.fontFamily,lines:r.getClientRects().length};
    }
    const d=text(date),t=text(time),edge=date.getBoundingClientRect().right;
    const divider=edge-parseFloat(getComputedStyle(date).borderRightWidth);
    return {platform:host.dataset.platform,dpr:devicePixelRatio,d,t,divider,left:divider-d.end,right:t.x-edge,
        overlap:d.end>t.x,clip:d.x<host.getBoundingClientRect().left||t.end>host.getBoundingClientRect().right||
        document.documentElement.scrollWidth>innerWidth||d.lines!==1||t.lines!==1};
}

export async function review({cmd,evaluate,wait},role,out){
    const native=process.argv.includes('--bridge');
    if(process.argv.includes('--baseline')){
        await cmd('Emulation.setUserAgentOverride',{userAgent:'Mozilla/5.0 (Linux; Android 14; Test; wv) AppleWebKit/537.36 Version/4.0 Chrome/132.0 Mobile Safari/537.36'});
    }
    const go=path=>evaluate(`history.pushState({},'','${path}');dispatchEvent(new PopStateEvent('popstate'));true`);
    await wait('document.querySelector(".dash-panel")','home');
    await evaluate(`(()=>{
        if(${native})window.Capacitor={getPlatform:()=>'android',isNativePlatform:()=>true};
        const fmt=Date.prototype.toLocaleDateString;
        Date.prototype.toLocaleDateString=function(l,o){return fmt.call(o?.weekday==='long'?new Date(2026,8,30,12):this,l,o)};
        window.fixedTime='02:33:28 AM';
        const time=Date.prototype.toLocaleTimeString;
        Date.prototype.toLocaleTimeString=function(l,o){return o?.second?window.fixedTime:time.call(this,l,o)};
    })()`);
    const rows=[];
    for(const lang of ['both','en']){
        await go('/settings/application/language');
        await wait('document.querySelector("select[aria-label=Language]")','language');
        await evaluate(`(()=>{const s=document.querySelector('select[aria-label=Language]');s.value='${lang}';s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
        for(const width of [320,360,390,412]){
            await cmd('Emulation.setDeviceMetricsOverride',{width,height:820,deviceScaleFactor:2,mobile:true});
            await go('/');
            await wait('document.querySelector(".dash-panel .ad-face")','home');
            await evaluate('scrollTo(0,Math.ceil(document.querySelector(".dash-panel").getBoundingClientRect().height));true');
            await wait('getComputedStyle(document.querySelector(".mobile-time")).opacity==="1"','visible white header');
            await evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))');
            const read=()=>evaluate('('+measure+')()');
            const row={role,lang,width,...await read()};
            rows.push(row);
            writeFileSync(out(role+'.json'),JSON.stringify(rows,null,2));
            const height=await evaluate('Math.floor(document.querySelector(".topbar").getBoundingClientRect().bottom)');
            const y=await evaluate('scrollY');
            const {data}=await cmd('Page.captureScreenshot',{format:'png',clip:{x:0,y,width,height,scale:1}});
            writeFileSync(out(role+'-'+lang+'-'+width+'.png'),Buffer.from(data,'base64'));
            assert.equal(row.platform,native?'android':'web');
            assert.match(row.d.value,/2026/);
            if(native){
                assert.ok(!row.clip&&row.left>0&&Math.abs(row.left-row.right)<.15,JSON.stringify(row));
                await evaluate("window.fixedTime='11:59:59 PM'");
                await wait('document.querySelector(".mobile-time b").textContent===window.fixedTime','clock tick');
                const pm=await read();
                assert.ok(!pm.clip&&pm.divider===row.divider&&pm.t.x===row.t.x&&pm.t.font===row.t.font);
                await evaluate("window.fixedTime='02:33:28 AM'");
                await wait('document.querySelector(".mobile-time b").textContent===window.fixedTime','AM tick');
            }
            console.log('PASS',role,lang,width,row.platform);
        }
    }
}
