import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {browser} from './m29Devices.mjs';
import {Committee,User} from '../models/index.js';
import {amount} from '../../client/src/universal-ui/utils/formatAmount.js';

const before=process.argv.includes('--baseline');
const dir=resolve(process.argv[3],'..',before?'before-cards':'after-cards');
const save=(name,data)=>writeFileSync(resolve(dir,name),data);
const widths=[320,360,390,768,1280];
const green='rgb(16, 117, 82)';

async function creation(page,go,admin){
    const form='document.querySelector(".resource-capacity").parentElement';
    const committees=[];
    for(const dueDay of [5,15,20]){
        const field=form+'.querySelector("input[type=number]")';
        await page.wait(field,'creation due day');
        const input=await page.evaluate(`(()=>{const e=${field};return [e.min,e.max,e.value,e.disabled,e.getBoundingClientRect().width]})()`);
        assert.deepEqual(input.slice(0,2),['5','28']);
        if(dueDay!==20)assert.equal(input[2],'5');
        assert.ok(!input[3] && input[4]>0);
        await page.evaluate(form+'.querySelector("input").focus()');
        await page.cmd('Input.insertText',{text:'Window '+dueDay});
        await page.evaluate(`(()=>{const e=${field};Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'${dueDay}');e.dispatchEvent(new Event('input',{bubbles:true}));e.scrollIntoView({block:'center'})})()`);
        await page.wait('!'+form+'.querySelector("button.primary").disabled','create enabled');
        save('form-'+dueDay+'.png',Buffer.from((await page.cmd('Page.captureScreenshot')).data,'base64'));
        await page.evaluate(form+'.querySelector("button.primary").click()');
        if(dueDay===5){
            await page.wait('document.querySelector(".welcome")','initial selection');
            await go(page,'/settings');
        }
        await page.wait('document.querySelector(".resource-capacity")?.innerText.includes("'+(committees.length+1)+' of 5")','created');
        const committee=await Committee.findOne({admin:admin.id,name:'Window '+dueDay}).lean();
        assert.equal(committee.dueDay,dueDay);
        committees.push(committee);
    }
    console.log('PASS first committee and Settings create, default, range and persisted 5,15,20');
    return committees;
}

function inspect(){
    const card=document.querySelector('.next-installment');
    const head=card.querySelector('.section-head'),value=head.querySelector('strong');
    const content=card.querySelector('.card-content'),clock=card.querySelector('time');
    const rect=e=>e.getBoundingClientRect(),r=rect(card);
    const trigger=head.lastElementChild;
    return {
        clip:{x:r.left+scrollX,y:r.top+scrollY,width:r.width,height:r.height,scale:1},
        heading:head.querySelector('.heading b').innerText,
        count:card.innerText.split('Next Installment').length-1,
        buttons:card.querySelectorAll('button,[role=button]').length,
        icons:head.querySelectorAll('svg').length,
        calendar:!!head.querySelector('.lucide-calendar'),
        trigger:trigger.matches('.lucide-chevron-down,.lucide-chevron-right') &&
            Math.abs(rect(head).right-rect(trigger).right)<1,
        header:head.innerText.replace(/\s/g,''),
        open:head.getAttribute('aria-expanded'),amount:value?.innerText,color:value&&getComputedStyle(value).color,
        date:clock?.innerText,dueAt:clock?.dateTime,first:content?.firstElementChild?.innerText,
        dateColor:clock&&getComputedStyle(clock).color,
        dateGap:clock&&rect(content).right-parseFloat(getComputedStyle(content).paddingRight)-rect(clock).right,
        paid:card.querySelector('[role=status]')?.innerText,
        values:[...card.querySelectorAll('.calculation > .bill-row .value')].map(e=>e.innerText),
        fit:card.scrollWidth<=card.clientWidth && head.scrollWidth<=head.clientWidth,
        content:!!content
    };
}

async function capture(page,member,day,paid,mode,width,expanded){
    const name=[day,paid?'paid':'unpaid',mode,width,expanded?'open':'closed'].join('-');
    await page.evaluate('document.querySelector(".next-installment").scrollIntoView({block:"center",behavior:"instant"})');
    await page.evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))');
    const v=await page.evaluate('('+inspect.toString()+')()');
    save(name+'.json',JSON.stringify(v));
    const shot=await page.cmd('Page.captureScreenshot',{captureBeyondViewport:true,clip:v.clip});
    save(name+'.png',Buffer.from(shot.data,'base64'));
    assert.equal(v.heading,'Next Installment');
    assert.equal(v.count,1);
    assert.equal(v.buttons,1);
    assert.equal(v.icons,2);
    assert.ok(v.calendar && v.trigger && v.fit,name+' header');
    assert.equal(v.content,expanded);
    assert.equal(v.open,String(expanded));
    const payable=before && expanded?undefined:amount(member.payable);
    assert.equal(v.amount,payable);
    assert.equal(v.header,'NextInstallment'+(payable||''));
    if(payable)assert.equal(v.color,green);
    if(!expanded){
        assert.equal(v.date,undefined);
        assert.equal(v.paid,undefined);
        return;
    }
    const [year,month]=member.nextMonth.split('-');
    const expected=String(day-4).padStart(2,'0')+'..'+String(day).padStart(2,'0')+'/'+month+'/'+year;
    assert.equal(v.date,expected);
    assert.equal(v.first,expected);
    assert.equal(v.dueAt,member.dueAt);
    if(!before){
        assert.equal(v.dateColor,green);
        assert.ok(Math.abs(v.dateGap)<1,name+' right edge '+v.dateGap);
    }
    if(paid){
        assert.ok(v.paid.includes(mode==='en'?'Current month paid':'भुगतान हो चुका'));
        assert.deepEqual(v.values,[]);
    }else{
        const q=member.nextInstallment;
        assert.deepEqual(v.values,[q.installment,q.charge,q.fine,q.minimum].map(amount));
        assert.equal(v.paid,undefined);
    }
}

export async function verify(ctx,go){
    mkdirSync(dir,{recursive:true});
    const {password}=await User.findById(ctx.member.id).select('+password');
    const admin=await User.create({name:'Window Admin',username:'windowadmin',role:'Admin',password});
    const auth=await ctx.login(admin);
    await browser({...ctx,scenario:async device=>{
        const settings=await device(auth,true);
        const committees=await creation(settings,go,admin);
        await settings.close();
        for(const c of committees){
            const day=c.dueDay;
            if(before && day!==20)continue;
            const member=await User.create({name:'Window Member',username:'window'+day,role:'Member',committee:c._id,monthlyInstallment:3500,password});
            const session=await ctx.login(member);
            const page=await device(session,true);
            const scoped={...auth,scope:String(c._id)};
            for(const paid of [false,true]){
                if(paid){
                    const {bill}=await ctx.api(scoped,'loans/overview?member='+member.id);
                    const {period,minimum,principal}=bill;
                    await ctx.api(scoped,'deposits',{operationId:randomUUID(),member:member.id,day:bill.day,period,minimum,principal,actual:minimum});
                    await page.cmd('Page.reload');
                    await page.wait('document.querySelector(".next-installment [role=status]")','paid');
                }
                const data=(await ctx.api(session,'summary')).dashboard.member;
                assert.equal(data.status==='Paid',paid);
                assert.equal(data.payable,paid?'0.00':data.nextInstallment.minimum);
                for(const mode of ['both','en']){
                    await page.wait('document.querySelector(".next-installment")','card ready');
                    await page.evaluate(`(()=>{const s=document.querySelector('select[aria-label=Language]');s.value='${mode}';s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
                    for(const width of widths){
                        await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:940,deviceScaleFactor:1,mobile:width<700});
                        for(const open of [true,false]){
                            await capture(page,data,day,paid,mode,width,open);
                            await page.evaluate('document.querySelector(".next-installment button").click()');
                        }
                    }
                }
                console.log('PASS',day,paid?'paid':'unpaid','both modes and five widths');
            }
            await page.close();
        }
    }});
}
