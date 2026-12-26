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
        for(const auth of [a,b]){
            const page=await device(auth,true);
            await page.wait('document.querySelector(".dash-panel .ad-face")','animated slides');
            const read=()=>page.evaluate(`(()=>{
                const el=s=>document.querySelector(s),rect=s=>{const {x,y,width,height}=el(s).getBoundingClientRect();return [x,y,width,height]};
                return {box:rect('.dash-panel'),avatar:rect('.topline .msg-avatar'),bell:rect('.topline button:last-child'),
                    opacity:+getComputedStyle(el('.mobile-time')).opacity,theme:el('meta[name=theme-color]').content,
                    ad:el('.ad-face').ariaLabel,overflow:document.documentElement.scrollWidth>innerWidth}
            })()`);
            const scroll=async n=>page.evaluate('new Promise(done=>{scrollTo(0,'+n+');requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))})');
            for(const width of [320,360,390,768,1280]){
                await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:840,deviceScaleFactor:1,mobile:true});
                await scroll(0);
                const first=await read();
                assert.equal(first.overflow,false);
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
                assert.ok(Math.abs(first.avatar[2]-width*101/1080)<1);
                assert.equal(first.opacity,0);
                for(const [x,type] of [[265,'touchStart'],[140,'touchMove'],[60,'touchMove'],[0,'touchEnd']])
                    await page.cmd('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:132}]:[]});
                const changed=await read();
                assert.notEqual(first.ad,changed.ad);
                assert.notEqual(first.theme,changed.theme);
                await scroll(90);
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
            console.log('PASS',auth.user.role,'five widths, swipe, reverse scroll, icons and theme');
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
            const info=(await api(b,'summary')).dashboard.member;
            assert.equal(info.status==='Paid',paid);
            const page=await device(await ctx.login(member),true);
            await page.wait('document.querySelector(".next-installment button")','installment');
            await page.evaluate('document.querySelector(".next-installment button").click()');
            await page.wait('document.querySelector(".next-installment time")','payment date');
            const card=await page.evaluate(`(()=>{const c=document.querySelector('.next-installment');
                return [c.querySelector('time').dateTime,c.querySelectorAll('button').length,!!c.querySelector('[role=status]'),c.innerText]})()`);
            assert.deepEqual(card.slice(0,3),[info.dueAt,1,false]);
            assert.doesNotMatch(card[3],/Current month paid|Payable Amount Details|भुगतान हो चुका/i);
            console.log('PASS installment',info.status,'date and no redundant status');
        }
    }});
}
