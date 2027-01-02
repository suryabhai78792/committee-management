import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import {Committee} from '../models/index.js';
import {browser} from './m29Devices.mjs';

export async function verify(ctx){
    const {api,a,b,c,group,fresh,uri,rs,password,origin}=ctx;
    const body=n=>({name:'Real '+n,duration:1,startDate:'2099-01-'+String(n<=4?n*5:25).padStart(2,'0')});
    const create=(auth,n,code=201)=>api(auth,'committees',body(n),code);
    async function check(auth,n){
        const {committees,quota}=await api(auth,'committees');
        assert.equal(committees.length,n);
        assert.deepEqual(quota,{used:n,maximum:5,remaining:5-n});
    }
    const original=await Committee.findById(group.id).lean();
    await check(fresh,0);
    await create(b,1,403);
    assert.equal((await api(b,'committees')).quota,undefined);
    await api(a,'committees',{...body(2),admin:c.user.id,quota:20,demo:true},400);
    const insert=Committee.create;
    let injected=false;
    try{
        Committee.create=async function(...args){
            await insert.apply(this,args);
            injected=true;
            throw Error('synthetic post-insert interruption');
        };
        await create(a,2,500);
    }finally{Committee.create=insert}
    assert.ok(injected);
    await check(a,1);
    console.log('PASS role restriction, forged fields rejected and failed insertion rolled back');
    for(let n=2;n<=4;n++)await create(a,n);
    await check(a,4);
    const worker=fork(new URL('./quotaWorker.mjs',import.meta.url),[],{stdio:['ignore','ignore','ignore','ipc']});
    const message=()=>once(worker,'message',{signal:AbortSignal.timeout(25000)});
    const exit=once(worker,'exit');
    try{
        const ready=message();
        worker.send({uri,rs,password});
        assert.equal((await ready)[0],'ready');
        const remote=message();
        worker.send('start');
        const local=await Promise.all([1,2,3].map(i=>fetch(origin+'/api/committees',{
            method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+a.token},
            body:JSON.stringify(body('race '+i)),signal:AbortSignal.timeout(15000)
        })));
        const statuses=[...local.map(r=>r.status),...(await remote)[0]];
        assert.deepEqual(statuses.sort(),[201,409,409,409,409,409]);
        assert.equal((await exit)[0],0);
    }finally{if(worker.exitCode===null)worker.kill()}
    await check(a,5);
    assert.equal((await create(a,6,409)).code,'COMMITTEE_LIMIT');
    await check(c,1);
    await create(c,2);
    await check(c,2);
    assert.deepEqual(await Committee.findById(group.id).lean(),original);
    console.log('PASS two API processes, one of six wins final slot, independent Admin, original unchanged');
    await browser({...ctx,scenario:async device=>{
        const page=await device(fresh,true);
        const capacity=async n=>{
            await page.wait('document.querySelector(".resource-capacity")?.innerText.includes("'+n+' of 5")','capacity '+n);
            assert.ok(await page.evaluate('document.querySelector(".resource-capacity").innerText.includes("Remaining capacity · '+(5-n)+'")'));
        };
        const form='document.querySelector(".resource-capacity").parentElement';
        const name=async()=>{
            await page.evaluate(`(()=>{
                const form=${form},month=form.querySelector('input[type=month]');
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(month,'2099-01');
                month.dispatchEvent(new Event('input',{bubbles:true}));
            })()`);
            await page.evaluate(`(()=>{
                const slot=${form}.querySelectorAll('select')[1];
                slot.value=[...slot.options].find(o=>o.value&&!o.disabled)?.value||'';
                slot.dispatchEvent(new Event('change',{bubbles:true}));
            })()`);
            await page.evaluate(form+'.querySelector("input").focus()');
            await page.cmd('Input.insertText',{text:'Test'});
        };
        await capacity(0);
        await name();
        await page.evaluate(form+'.querySelector("button.primary").click()');
        await page.wait('document.querySelector("main.page .section-head")','first committee selected');
        await check(fresh,1);
        const selected=(await api(fresh,'committees')).committees[0]._id;
        await page.evaluate('history.pushState({},"","/settings/account/quota");dispatchEvent(new PopStateEvent("popstate"))');
        await capacity(1);
        for(let n=2;n<=5;n++){
            await name();
            await page.wait('!'+form+'.querySelector("button.primary").disabled','ready');
            await page.evaluate(form+'.querySelector("button.primary").click()');
            await capacity(n);
            await check(fresh,n);
        }
        await name();
        assert.ok(await page.evaluate(form+'.querySelector("button.primary").disabled && document.body.innerText.includes("Committee limit reached")'));
        await page.evaluate('history.pushState({},"","/settings/committee/switch");dispatchEvent(new PopStateEvent("popstate"))');
        await page.wait('document.querySelector("select[aria-label=Committee]")','switcher');
        assert.equal(await page.evaluate('document.querySelector("select[aria-label=Committee]").value'),selected);
        await create(fresh,6,409);
        await check(fresh,5);
        console.log('PASS mobile onboarding and settings 0 through 5, disabled sixth, selection retained and direct API denied');
    }});
}
