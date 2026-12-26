import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

function inspect(){
    const card=document.querySelector('.member-details');
    const rows=[...card.querySelectorAll('.metric')];
    const label=rows[0].querySelector('.dual');
    const range=document.createRange();
    range.selectNodeContents(label);
    const time=document.querySelector('.next-installment time');
    const rect=card.getBoundingClientRect();
    return {
        clip:{x:rect.x+scrollX,y:rect.y+scrollY,width:rect.width,height:rect.height,scale:1},
        labels:rows.map(r=>r.querySelector('.dual').textContent),
        amounts:rows.map(r=>r.querySelector('b').textContent),
        edges:rows.map(r=>r.querySelector('b').getBoundingClientRect().right),
        lines:new Set([...range.getClientRects()].map(r=>Math.round(r.top))).size,
        date:time?.parentElement.innerText,
        nested:!!card.querySelector('.cream'),
        fit:card.scrollWidth<=card.clientWidth && rows.every(r=>r.scrollWidth<=r.clientWidth)
    };
}

export async function verifyMemberDisplay(page,name,data){
    // The cache check opens another tab. Chrome suspends frame callbacks in hidden tabs.
    await page.cmd('Page.bringToFront');
    await page.wait('document.visibilityState==="visible"','visible financial card');
    const out=file=>resolve(process.argv[3],'..',file);
    const money=v=>'₹'+Number(v).toLocaleString('en-IN',{minimumFractionDigits:Number(v)%1?2:0});
    const values=[data.paid,data.interestShare,data.fineShare,data.totalAmount,data.expenseShare,data.personal].map(money);
    values[4]='− '+values[4];
    for(const mode of ['both','en']){
        if(mode==='en'){
            await page.evaluate('document.querySelector("[aria-label=Profile]").click()');
            await page.wait('document.querySelector(".drawer select[aria-label=Language]")','language');
            await page.evaluate(`(()=>{const e=document.querySelector('.drawer select[aria-label=Language]');e.value='en';e.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('.drawer button').click()})()`);
        }
        const labels=mode==='en'
            ?['Total Installments Paid','Total Interest Share','Total Fine Share','Total Amount','Total Expense Share','Total Personal Balance']
            :['कुल जमा किस्त','कुल ब्याज का हिस्सा','कुल फाइन का हिस्सा','कुल राशि','कुल खर्च का हिस्सा','कुल व्यक्तिगत बैलेंस'];
        labels[0]+=' ('+data.count+')';
        for(const width of [320,360,390,768,1280]){
            const key=name+'-'+mode+'-'+width;
            await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:950,deviceScaleFactor:1,mobile:width<700});
            await page.evaluate('document.querySelector(".member-details").scrollIntoView({block:"center",behavior:"instant"})');
            await page.evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))');
            const view=await page.evaluate('('+inspect.toString()+')()');
            writeFileSync(out(key+'.json'),JSON.stringify(view));
            const shot=await page.cmd('Page.captureScreenshot',{captureBeyondViewport:true,clip:view.clip});
            writeFileSync(out(key+'.png'),Buffer.from(shot.data,'base64'));
            assert.deepEqual(view.labels,labels,key);
            assert.deepEqual(view.amounts,values,key);
            assert.equal(view.lines,1,key);
            assert.ok(view.fit && !view.nested && Math.max(...view.edges)-Math.min(...view.edges)<1,key);
            if(name==='active')assert.match(view.date,/^\d{2}\.\.\d{2}\/\d{2}\/\d{4}$/);
        }
        console.log('PASS member calculations',name,mode,'five widths');
    }
}
