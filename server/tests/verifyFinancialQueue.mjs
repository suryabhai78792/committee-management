import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {Committee,Deposit,Expense,Transaction,User} from '../models/index.js';
import {period,day} from '../controllers/accounting.js';
import {browser} from './m29Devices.mjs';

// Installed only in m29Replica's opt-in disposable loopback app.
export function installFaults(app){
    const test=app.locals.queueTest={posts:[],lookups:[],mode:null};
    app.get('/api/operations/:key',(req,res,next)=>{
        test.lookups.push(req.params.key);
        if(test.blockLookup && !req.params.key.startsWith('monthly-'))return res.sendStatus(503);
        next();
    });
    app.post('/api/committee/expenses',(req,res,next)=>{
        test.posts.push(req.body.operationId);
        const mode=test.mode;
        test.mode=null;
        console.log('Queue transport',test.posts.length,mode||'normal');
        // Send headers first so a dropped reused socket cannot be retried by Chrome itself.
        function interrupt(){
            res.set('Content-Type','application/json');
            res.write('{');
            setTimeout(()=>res.destroy(),30);
        }
        if(mode==='disconnect')return interrupt();
        if(mode==='hold'){
            test.interrupt=()=>res.destroy();
            return;
        }
        if(mode==='lost'){
            const json=res.json.bind(res);
            res.json=result=>res.statusCode===201?interrupt():json(result);
        }
        next();
    });
}

export async function verifyQueue(ctx,go){
    const {a,b,api,app,group,member,until,admin,login,other}=ctx;
    const test=app.locals.queueTest,committee=group.id,now=new Date(),p=period(now);
    await Committee.updateOne({_id:committee},{$set:{duration:1,startedAt:new Date(+now-86400000),
        dueDay:Math.max(5,Math.min(28,day(now))),openingCash:0,liabilities:0,financeRevision:0,
        electorateVersion:0,policies:[{from:p-1,rate:2,daily:0}]}});
    await User.updateOne({_id:member.id},{$set:{monthlyInstallment:1000}});
    const {bill}=await api(a,'loans/overview?member='+member.id);
    await api(a,'deposits',{operationId:randomUUID(),member:member.id,period:p,day:bill.day,
        principal:bill.principal,minimum:bill.minimum,actual:bill.minimum});
    await api(b,'loans/vote/operations/'+randomUUID(),undefined,404);
    await api(a,'loans/vote/operations/'+randomUUID(),undefined,403);
    const state=(page,s)=>page.wait('document.querySelector(".payment-status[data-state='+s+']")','queue '+s);
    const click=(page,selector)=>page.evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
    async function expense(page,n){
        await go(page,'/deposit');
        await page.wait('document.querySelector("[data-action=expense]")','expense control');
        if(!await page.evaluate('!!document.querySelector(".expense form")'))await click(page,'[data-action=expense]');
        await page.wait('document.querySelector(".expense form button:enabled")','authorized expense');
        await page.wait('document.querySelector(".expense form")','expense form');
        await page.evaluate(`(()=>{
            const f=document.querySelector(".expense form");
            f.parentElement.open=true;
            f.elements.amount.value=${JSON.stringify(String(n))};
            f.elements.category.value='Synthetic';
            f.elements.purpose.value='Restart';
        })()`);
    }
    const post=page=>click(page,'.expense form button');
    async function retry(page){
        await state(page,'pending');
        await click(page,'.payment-status button');
        await page.wait('document.querySelector(".payment-status .primary")','explicit confirmation');
        await click(page,'.payment-status .primary');
        await state(page,'confirmed');
    }
    const count=async n=>assert.equal(await Expense.countDocuments({committee}),n);
    await browser({...ctx,scenario:async device=>{
        let page=await device(a),peer=await device(b,true);
        if(process.argv.includes('--v20')){
            await expense(page,10);
            await page.network(true);
            await page.wait('document.querySelector(".connection.down")&&document.querySelector(".expense button:disabled")','offline blocked');
            await post(page);
            assert.equal(test.posts.length,0);
            await count(0);
            await page.network(false);
            await page.wait('document.querySelector(".expense form button:enabled")','verified reconnect');
            test.mode='disconnect';
            await post(page);
            await state(page,'pending');
            await count(0);
            page=await page.restart();
            await state(page,'pending');
            assert.equal(test.posts.length,1);
            await retry(page);
            assert.equal(test.posts[0],test.posts[1]);
            await count(1);
            console.log('PASS offline denied, interrupted request, PIN restart, explicit same-ID retry');
            await expense(page,11);
            test.mode='lost';test.blockLookup=true;
            await post(page);
            await state(page,'pending');
            await count(2);
            await page.network(true);
            await page.wait('document.querySelector(".connection.down")','disconnect');
            test.blockLookup=false;
            await page.network(false);
            await state(page,'confirmed');
            await page.wait('!document.querySelector(".connection")','settled after server lookup');
            assert.equal(test.posts.length,3);
            assert.ok(test.lookups.includes(test.posts[2]));
            await count(2);
            console.log('PASS lost response reconciled without duplicate posting');
            const otherTab=await page.another();
            await Promise.all([expense(page,12),expense(otherTab,12)]);
            await Promise.all([post(page),post(otherTab)]);
            await until(async()=>await Expense.countDocuments({committee})===3);
            await delay(450);
            await count(3);
            assert.equal(test.posts.length,4);
            assert.equal((await api(b,'summary')).dashboard.member.personal,'967.00');
            console.log('PASS two tabs, one expense and reconciled Member balance');
            return;
        }
        await expense(page,10);
        await page.network(true);
        await page.wait('!navigator.onLine','offline');
        await post(page);
        await state(page,'pending');
        await count(0);
        page=await page.restart();
        await state(page,'pending');
        assert.equal(test.posts.length,0);
        await retry(page);
        await count(1);
        assert.ok(test.lookups.includes(test.posts[0]));
        console.log('PASS offline before submit, same-profile browser restart, review and verified retry');

        await expense(page,11);
        test.mode='disconnect';
        await post(page);
        await until(()=>test.posts.length===2);
        await state(page,'pending');
        await page.cmd('Page.reload',{ignoreCache:true});
        await page.wait('document.querySelector(".welcome") || document.querySelector(".expense")','app restored');
        await state(page,'pending');
        const replacement=await page.another();
        await page.close();
        page=replacement;
        await state(page,'pending');
        await count(1);
        await retry(page);
        assert.equal(test.posts[1],test.posts[2]);
        await count(2);
        console.log('PASS connection loss during request, reload and replacement tab reuse same identity');

        await expense(page,12);
        test.mode='lost';
        test.blockLookup=true;
        await post(page);
        await until(async()=>await Expense.countDocuments({committee})===3);
        await state(page,'pending');
        await page.cmd('Page.reload',{ignoreCache:true});
        await state(page,'pending');
        assert.equal(test.posts.length,4);
        test.blockLookup=false;
        await page.evaluate('window.dispatchEvent(new Event("online"))');
        await state(page,'confirmed');
        assert.equal(test.posts.length,4);
        assert.ok(test.lookups.includes(test.posts[3]));
        await peer.wait('Array.from(document.querySelectorAll(".metric b")).some(x=>x.textContent.includes("967"))','member ledger');
        console.log('PASS committed response lost, unavailable lookup, server receipt reconciled without POST, Member dashboard 967');

        await expense(page,99999);
        await post(page);
        await state(page,'failed');
        await count(3);
        console.log('PASS definitive server rejection retained, no optimistic credit');

        await expense(page,13);
        test.mode='hold';
        await post(page);
        await until(()=>test.interrupt);
        await state(page,'processing');
        page=await page.crash();
        test.interrupt();
        await state(page,'pending');
        await count(3);
        await retry(page);
        await count(4);
        assert.equal(test.posts[5],test.posts[6]);
        console.log('PASS isolated Chrome process crash while processing, IndexedDB survives, retry exactly once');

        const tab=await page.another();
        await Promise.all([expense(page,14),expense(tab,14)]);
        await Promise.all([post(page),post(tab)]);
        await until(async()=>await Expense.countDocuments({committee})===5);
        await Promise.all([state(page,'confirmed'),state(tab,'confirmed')]);
        await delay(300);
        assert.equal(test.posts.length,8);
        await count(5);
        await tab.close();
        assert.equal((await api(b,'summary')).dashboard.member.personal,'940.00');
        console.log('PASS simultaneous submissions across two tabs, one expense and one operation');

        await expense(page,15);
        test.mode='disconnect';
        await post(page);
        await until(()=>test.posts.length===9);
        await state(page,'pending');
        const created=await api(a,'committees',{name:'Separate',duration:1},201);
        await page.evaluate('window.dispatchEvent(new Event("committee:list"))');
        const choose=async id=>{
            await page.wait('document.querySelector("select[aria-label=Committee]")','committee picker');
            await page.evaluate(`(()=>{const el=document.querySelector('select[aria-label=Committee]');el.value='${id}';el.dispatchEvent(new Event('change',{bubbles:true}))})()`);
            await page.wait(`document.querySelector('select[aria-label=Committee]')?.value==='${id}' && !!document.querySelector('.topbar')`,'selected committee');
        };
        await choose(created.committee._id);
        assert.equal(await page.evaluate('!!document.querySelector(".payment-status")'),false);
        await choose(committee);
        await state(page,'pending');
        assert.equal(test.posts.length,9);
        assert.equal(await Expense.countDocuments({committee:created.committee._id}),0);
        console.log('PASS switch isolates pending operation and return does not silently replay');

        await click(page,'[aria-label=Profile]');
        await page.wait('document.querySelector(".logout")','logout');
        await click(page,'.logout');
        await page.wait('document.querySelector(".login-card")','signed out');
        async function enter(user){
            const session=await login(user);
            await page.evaluate('localStorage.setItem("committee_token",'+JSON.stringify(session.token)+')');
            await page.cmd('Page.navigate',{url:ctx.origin+'/'});
        }
        await enter(other);
        await page.wait('document.querySelector(".welcome")','other account');
        assert.equal(await page.evaluate('!!document.querySelector(".payment-status")'),false);
        await enter(admin);
        await choose(committee);
        await state(page,'pending');
        assert.equal(test.posts.length,9);
        await User.updateOne({_id:admin._id},{$set:{active:false}});
        await page.evaluate('window.dispatchEvent(new Event("online"))');
        await page.wait('document.querySelector(".login-card")','access revoked');
        assert.equal(test.posts.length,9);
        await User.updateOne({_id:admin._id},{$set:{active:true}});
        await enter(admin);
        await choose(committee);
        await state(page,'pending');
        await retry(page);
        assert.equal(test.posts[8],test.posts[9]);
        await count(6);
        assert.equal(await Deposit.countDocuments({committee}),1);
        assert.equal(await Transaction.countDocuments({committee,type:'expense'}),6);
        assert.equal((await api(b,'summary')).dashboard.committee.balance,'925.00');
        console.log('PASS logout, other account, revoked access and fresh explicit retry, six ledger entries and 925 balance');
    }});
}
