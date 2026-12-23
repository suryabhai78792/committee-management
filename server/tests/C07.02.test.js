import {profiles,select,choose,ready} from './C07.01.test.js';
import {Committee,Message} from '../models/index.js';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
export async function run(ctx) {
    await profiles(ctx,async ([p,q,r],[A,B,C])=>{
        const row={userId:ctx.a.user.id,committeeId:A,clientMessageId:randomUUID(),body:'pending A',createdAt:new Date().toISOString(),state:'pending'};
        const queue = row=>p.evaluate(`new Promise((resolve,reject)=>{
            const req=indexedDB.open('committee-message-outbox');
            req.onsuccess=()=>{const tx=req.result.transaction('pending','readwrite');
            tx.objectStore('pending').add(${JSON.stringify(row)});
            tx.oncomplete=()=>resolve(true);tx.onabort=reject}
        })`);
        await queue(row);
        await p.evaluate(`(()=>{const send=XMLHttpRequest.prototype.send;
            XMLHttpRequest.prototype.send=function(...args){
                XMLHttpRequest.prototype.send=send;
                setTimeout(()=>{try{send.apply(this,args)}catch{}},700)
            }
        })()`);
        await choose(p,B);
        await choose(p,C);
        await ready(p,C);
        await ctx.until(async()=>await Message.countDocuments({committee:A,body:row.body})===1);
        assert.equal(await Message.countDocuments({body:row.body}),1);
        await Committee.updateOne({_id:A},{admin:ctx.c.user.id});
        await choose(p,A);
        await ready(p,C);
        await ready(q,B);
        await ready(r,C);
        assert.equal(await p.evaluate(select+'.value'),C);
        const rooms=ctx.io.of('/').adapter.rooms;
        assert(!rooms.get('committee:'+A)?.size);
        assert.equal(rooms.get('committee:'+C)?.size,2);
        const held={...row,clientMessageId:randomUUID(),body:'held A'};
        await queue(held);
        const refresh=()=>p.evaluate('window.dispatchEvent(new Event("committee:list"))');
        await refresh();
        await p.wait(select+'.options.length===3','revoked A removed');
        assert.equal(await Message.countDocuments({body:held.body}),0);
        await Committee.updateOne({_id:A},{admin:ctx.admin._id});
        await refresh();
        await ctx.until(async()=>await Message.countDocuments({committee:A,body:held.body})===1);
        await ready(p,C);
        console.log('PASS lost access holds queued A, revalidated list resumes A without leaving C');
        console.log('PASS rapid A/B/C, old outbox in A only, denied switch restored C, B/C independent, old room empty');
    });
}
