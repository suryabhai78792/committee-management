import {browser} from './m29Devices.mjs';
import assert from 'node:assert/strict';
export const select = 'document.querySelector("select[aria-label=Committee]")';
export const choose = (p,id)=>p.evaluate('(()=>{const s='+select+';s.value='+JSON.stringify(id)+';s.dispatchEvent(new Event("change",{bubbles:true}))})()');
export const ready = (p,id)=>p.wait(select+'?.value==="'+id+'" && document.querySelector(".welcome")','active committee');
export async function profiles(ctx,check){
    const {api,a,admin,group,login}=ctx;
    const ids=[group.id];
    for(const name of ['B','C']) ids.push((await api(a,'committees',{name ,duration:2},201)).committee._id);
    const accounts=[a,await login(admin),await login(admin)];
    await browser({...ctx,scenario:async device=>{
        const pages=[];
        for(const [i,auth] of accounts.entries()){
            const p=await device(auth,i===0);
            pages.push(p);
            console.log('select profile',i);
            await choose(p,ids[i]);
            await ready(p,ids[i]);
        }
        await check(pages,ids);
    }});
}
export async function run(ctx){
    await profiles(ctx,async ([a,b,c],ids)=>{
        const tab=await b.another();
        await choose(tab,ids[0]);
        await ready(tab,ids[0]);
        await b.cmd('Page.bringToFront');
        await b.cmd('Page.reload');
        await b.wait('document.readyState==="complete"','reload');
        await ready(b,ids[1]);
        for(const [i,p] of [a,b,c].entries()) assert.equal(await p.evaluate(select+'.value'),ids[i]);
        console.log('PASS mobile A, desktop B, third profile C, independent tab and reload');
    });
}
