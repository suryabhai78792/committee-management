import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const save=(file,data)=>writeFileSync(resolve(process.argv[3],'..',file),data);

export async function routes(ctx,device,go){
    for(const role of ['Admin','Member']){
        const admin=role==='Admin';
        const page=await device(admin?ctx.a:ctx.b,true);
        const paths=[['/','main.page .stack .section-head'],['/?report=finance','.financial-report'],['/?report=loans','.financial-report'],
            ['/history','.manual'],['/download','main h2']];
        if(admin)paths.push(['/deposit','.month-bar'],['/members','.page-title'],['/settings','main select[aria-label=Language]'],['/activity','main h2']);
        for(const mode of ['both','en']){
            await go(page,'/');
            await page.wait('document.querySelector("main.page .stack .section-head")','home');
            await page.evaluate('document.querySelector("[aria-label=Profile]").click()');
            await page.wait('document.querySelector(".drawer select[aria-label=Language]")','drawer');
            await page.evaluate(`(()=>{const s=document.querySelector('.drawer select[aria-label=Language]');s.value='${mode}';s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
            const check=async (key,scope)=>{
                await page.evaluate('new Promise(r=>setTimeout(()=>r(true),250))');
                const list=await page.evaluate(`[...document.querySelectorAll('h1,h2,h3,h4,h5,h6,legend,caption,.page-title small,summary,nav,button,thead th,[role=heading],a:not([data-report-content]) ${scope?', '+scope:''}')].map(e=>e.innerText).filter(Boolean)`);
                save(key+'.json',JSON.stringify(list));
                assert.ok(list.length && list.every(name=>!/[ऀ-ॿ]/.test(name)),key);
                save(key+'.png',Buffer.from((await page.cmd('Page.captureScreenshot')).data,'base64'));
            };
            const prefix=role+'-'+mode+'-route-';
            await check(prefix+'profile','.drawer');
            await page.evaluate('document.querySelector(".drawer button").click()');
            for(const [path,selector] of paths){
                await go(page,path);
                await page.wait('document.querySelector('+JSON.stringify(selector)+')',path);
                await check(prefix+(path.slice(1)||'home').replace('?report=','report-'),
                    mode==='en'||['/settings','/download','/activity'].includes(path)?'main':'');
            }
            await go(page,'/messages');
            await page.wait('document.querySelector(".chat")','messages');
            await check(prefix+'messages','.chat');
            console.log('PASS route names',role,mode);
        }
        await page.evaluate('localStorage.removeItem("committee_token")');
        await page.cmd('Page.navigate',{url:ctx.origin+'/login'});
        await page.wait('document.querySelector(".login-card")','login');
        assert.ok(await page.evaluate('!/[ऀ-ॿ]/.test(document.body.innerText)'));
        await page.close();
    }
}

export async function receiptLanguage(page,key,mode){
    const observed=await page.evaluate(`(()=>{
        const heading='h1,h2,h3,h4,h5,h6,[role=heading],.arrears-title,button,nav,summary,thead th';
        const labels=[...document.querySelectorAll('.payment .dual,.receipt-adjustments .dual')];
        return {
            controls:[...document.querySelectorAll(heading)].map(e=>e.innerText),
            labels:labels.filter(el=>!el.closest(heading)).map(e=>e.textContent),
            fit:document.documentElement.scrollWidth<=innerWidth,
            values:[...document.querySelectorAll('.payment .value')].map(e=>e.innerText)
        }
    })()`);
    save(key+'-language.json',JSON.stringify(observed));
    assert.ok(observed.controls.includes('Deposit Receipt'),key);
    assert.ok(observed.controls.every(s=>!/[ऀ-ॿ]/.test(s)),key+' English controls');
    assert.ok(observed.labels.length>=8 && observed.labels.every(s=>mode==='both'
        ?/[ऀ-ॿ]/.test(s)&&!/[a-z]/i.test(s):!/[ऀ-ॿ]/.test(s)),key+' receipt language');
    assert.ok(observed.fit && observed.values.every(v=>v.startsWith('₹')),key);
    return observed.values;
}

export async function receipts(ctx,deposit,unpaid,go,browser){
    await browser({...ctx,scenario:async device=>{
        for(const type of ['corrected-member','corrected-admin','immediate']){
            const page=await device(type==='corrected-member'?ctx.b:ctx.a,true);
            if(type==='immediate'){
                const {bill}=await ctx.api(ctx.a,'loans/overview?member='+unpaid.id);
                await go(page,'/deposit');
                await page.wait('document.querySelector("[data-action=add]:enabled")','add');
                await page.evaluate('document.querySelector("[data-action=add]").click()');
                await page.wait('document.querySelector("main select")','picker');
                await page.evaluate(`(()=>{const e=document.querySelector("main select");e.value="${unpaid.id}";e.dispatchEvent(new Event('change',{bubbles:true}))})()`);
                await page.wait('document.querySelector(".payment b")?.innerText==="Synthetic 3" && document.querySelector(".payment input")','unpaid');
                await page.evaluate('document.querySelector(".payment input").focus()');
                await page.cmd('Input.insertText',{text:bill.minimum});
                await page.wait('document.querySelector(".payment button:enabled")','save');
                await page.evaluate('document.querySelector(".payment button").click()');
            }else{
                await go(page,'/history?receipt='+deposit._id);
                await page.wait('document.querySelectorAll(".receipt-adjustments small").length>=5','corrections');
            }
            await page.wait('document.querySelector(".payment h2")?.innerText==="Deposit Receipt"','receipt');
            let original;
            for(const mode of ['both','en']){
                if(mode==='en'){
                    await page.evaluate('document.querySelector("[aria-label=Profile]").click()');
                    await page.wait('document.querySelector(".drawer select[aria-label=Language]")','mode');
                    await page.evaluate(`(()=>{const e=document.querySelector('.drawer select[aria-label=Language]');e.value='en';e.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('.drawer button').click()})()`);
                }
                for(const width of [320,360,390,768,1280]){
                    const key=type+'-'+mode+'-'+width;
                    await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<700});
                    const values=await receiptLanguage(page,key,mode);
                    original??=values;
                    assert.deepEqual(values,original,key);
                    if(width===390||width===320){
                        save(key+'.png',Buffer.from((await page.cmd('Page.captureScreenshot',{captureBeyondViewport:true})).data,'base64'));
                        await page.cmd('Emulation.setEmulatedMedia',{media:'print'});
                        assert.deepEqual(await receiptLanguage(page,key+'-print',mode),original);
                        const pdf=Buffer.from((await page.cmd('Page.printToPDF',{printBackground:true})).data,'base64');
                        assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
                        save(key+'.pdf',pdf);
                        await page.cmd('Emulation.setEmulatedMedia',{media:'screen'});
                    }
                }
                console.log('PASS receipt',type,mode);
            }
            await page.close();
        }
    }});
}

// Measure the actual grid and its first text baselines. Offscreen clones only
// measure the minimum unwrapped width of a larger synthetic case.
function inspect(){
    const english='h1,h2,h3,h4,h5,h6,summary,button,nav,thead th,[role=heading],.arrears-title';
    const translated=[...document.querySelectorAll(english)].filter(el=>/[ऀ-ॿ]/.test(el.innerText)).map(el=>el.innerText);
    const card=[...document.querySelectorAll('.category')].find(c=>c.querySelector('.heading b')?.innerText==='Member Loan Details');
    const rows=card?[...card.querySelectorAll('.metric')].map(r=>[r.querySelector('.dual').innerText,r.querySelector('b').innerText]):[];
    const result={translated,rows,extra:card?.querySelectorAll('.card-content > :not(.metric)').length};
    const line=document.querySelector('.loan-interest');
    if(!line)return result;
    const label=line.querySelector('.dual'),amount=line.querySelector('.value');
    const width=(el,text)=>{
        const temp=el.cloneNode(false);
        temp.style.cssText='position:fixed;left:-5000px;white-space:nowrap;width:max-content';
        temp.textContent=text;
        line.append(temp);
        const w=temp.getBoundingClientRect().width;
        temp.remove();
        return w;
    };
    function baseline(el){
        const probe=document.createElement('span');
        probe.style.cssText='display:inline-block;width:0;height:0;align-self:baseline;vertical-align:baseline';
        el.prepend(probe);
        const y=probe.getBoundingClientRect().bottom;
        probe.remove();
        return y;
    }
    const css=getComputedStyle(line),gap=parseFloat(css.columnGap);
    const available=line.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
    const needed=(l,v)=>width(label,l)+gap+width(amount,v);
    result.line={label:label.innerText,amount:amount.innerText,available,
        required:needed(label.innerText,amount.innerText),
        large:needed(label.innerText.replace(/₹[\d,]+/,'₹9,87,65,432'),'₹19,75,308.64'),
        font:css.fontSize,baseline:[baseline(label),baseline(amount)],
        height:label.offsetHeight,lineHeight:parseFloat(getComputedStyle(label).lineHeight),
        overflow:line.scrollWidth>line.clientWidth};
    return result;
}

export async function checkDisplay(page,name,mode){
    const view=await page.evaluate('('+inspect.toString()+')()');
    save(name+'-display.json',JSON.stringify(view));
    assert.deepEqual(view.translated,[],name);
    if(view.line){
        assert.equal(view.extra,0);
        assert.deepEqual(view.rows.map(r=>r[0]),mode==='en'
            ?['Total Loan','Total Loan Returned','Total Remaining Loan']
            :['कुल ऋण','कुल ऋण वापसी','कुल शेष ऋण']);
        assert.deepEqual(view.rows.map(r=>r[1]),['₹15,000','₹0','₹15,000']);
        assert.equal(view.line.label,(mode==='en'?'Loan Interest':'लोन का ब्याज')+' (₹15,000 × 2%)');
        assert.equal(view.line.amount,'₹300');
        assert.ok(!view.line.overflow);
        assert.ok(view.line.height<=view.line.lineHeight+1,name+' wrapped');
        assert.ok(Math.abs(view.line.baseline[0]-view.line.baseline[1])<1,name+' baseline');
        if(view.line.large>view.line.available)console.log('WIDTH LIMIT',name,view.line.large,view.line.available);
    }
    const shot=await page.cmd('Page.captureScreenshot',{captureBeyondViewport:true});
    save(name+'-screen.png',Buffer.from(shot.data,'base64'));
}

export async function edges(device,api,sameMonth,large){
    for(const account of [sameMonth,large]){
        const zero=account===sameMonth;
        const bill=(await api(account,'summary')).dashboard.member.nextInstallment;
        assert.deepEqual([bill.basis,bill.charge,bill.fine],zero?['0.00','0.00','0.00']:['98765432.00','1975308.64','0.00']);
        const page=await device(account,true);
        await page.wait('document.querySelector(".next-installment .section-head")','installment card');
        assert.equal(await page.evaluate('document.querySelector(".next-installment .section-head").getAttribute("aria-expanded")'),'false');
        assert.equal(await page.evaluate('!!document.querySelector(".next-installment .card-content")'),false);
        await page.evaluate('document.querySelector(".next-installment .section-head").click()');
        await page.wait('document.querySelector(".loan-interest")','interest');
        console.log('PASS Next Installment initially collapsed and expands correctly');
        for(const mode of ['both','en']){
            if(mode==='en'){
                await page.evaluate('document.querySelector("[aria-label=Profile]").click()');
                await page.wait('document.querySelector(".drawer select[aria-label=Language]")','language selector');
                await page.evaluate(`(()=>{const el=document.querySelector('.drawer select[aria-label=Language]');
                    el.value='en';el.dispatchEvent(new Event('change',{bubbles:true}))})()`);
                await page.evaluate('document.querySelector(".drawer button").click()');
                await page.wait('document.querySelector(".loan-interest .dual")?.innerText.startsWith("Loan Interest")','English interest');
            }
            for(const width of [320,360,390,768,1280]){
                const key=(zero?'same-month':'large')+'-'+mode+'-'+width;
                await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<700});
                await page.evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))');
                const view=await page.evaluate('('+inspect.toString()+')()');
                save(key+'.json',JSON.stringify(view));
                const {line}=view;
                assert.equal(line.amount,zero?'₹0':'₹19,75,308.64');
                assert.equal(line.label,(mode==='en'?'Loan Interest':'लोन का ब्याज')+(zero?' (₹0 × 2%)':' (₹9,87,65,432 × 2%)'));
                assert.equal(await page.evaluate('document.querySelector(".loan-interest + .bill-row .value").innerText'),'₹0');
                assert.ok(!line.overflow && line.font==='14px');
                assert.ok(await page.evaluate('document.documentElement.scrollWidth<=innerWidth'));
                if(line.height>line.lineHeight+1){
                    assert.ok(line.required>line.available);
                    console.log('CONSTRAINT',key,line.required,line.available);
                }else assert.ok(Math.abs(line.baseline[0]-line.baseline[1])<1);
                const shot=await page.cmd('Page.captureScreenshot',{captureBeyondViewport:true});
                save(key+'.png',Buffer.from(shot.data,'base64'));
            }
        }
        console.log('PASS amounts and visibility',zero?'same month':'large');
        await page.close();
    }
}
