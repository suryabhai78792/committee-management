import {initialize} from './financialFixtures.js';
import {profiles,choose,ready} from './C07.01.test.js';
import {count} from './C11.01.test.js';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
export async function run(ctx) {
    const rows=await initialize(ctx,[111,222,444]);
    await profiles(ctx,async ([p,q,r],[A,B,C])=>{
        await choose(r,A);
        await ready(r,A);
        const auth={...ctx.a,scope:A};
        const deposit=index=>ctx.api(auth,'deposits',rows[index-1]);
        const check=(page,n)=>page.wait('document.querySelector(".welcome") && document.body.innerText.includes("'+n+'")','balance '+n);
        await Promise.all([deposit(1,111),deposit(2,222)]);
        await Promise.all([check(p,333),check(r,333)]);
        const events=ctx.io.to('committee:'+A);
        for (const eventId of ['later','later','earlier']) events.emit('data:changed',{resource:'deposits',eventId,committeeId:A});
        await delay(450);
        assert.equal(await q.evaluate(count('summary')),1);
        assert.equal(await q.evaluate('document.body.innerText.includes("333")'),false);
        await r.network(true);
        await r.wait('!navigator.onLine','offline');
        await deposit(3,444);
        await check(p,777);
        await r.network(false);
        await check(r,777);
        await delay(350);
        const before=await p.evaluate(count('summary'));
        await ctx.api(auth,'deposits',{...rows[0],member:ctx.c.user.id,operationId:crypto.randomUUID()},404);
        await delay(300);
        assert.equal(await p.evaluate(count('summary')),before);
        assert.equal(await q.evaluate(count('summary')),1);
        console.log('PASS rapid deposits, A/A convergence, B isolated, duplicate/reordered hints, offline gap and rejected mutation');
    });
}
