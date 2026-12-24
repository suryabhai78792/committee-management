import assert from 'node:assert/strict';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {cents,decimal} from '../controllers/money.js';
import {once} from 'node:events';
import {browser} from './m29Devices.mjs';
import {controlCenter} from '../../scc/service.mjs';
import {connectPublications} from '../controllers/publications.js';
import {Committee,User,Notification} from '../models/index.js';

export async function verifyDelivery(ctx,path,voter,capture,go,third){
    const {app,dir,a,b,c,api,group,member,login,until}=ctx;
    const admin=randomUUID(),service=randomUUID();
    const config={admin,service,file:join(dir,'scc.sqlite')};
    const server=controlCenter(config);
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    const origin='http://127.0.0.1:'+server.address().port;
    const stop=connectPublications(app,origin,service);
    async function publish(body,status=body?201:200,key=admin){
        const res=await fetch(origin+'/publications',{method:body?'POST':'GET',headers:{
            Authorization:'Bearer '+key,'Content-Type':'application/json'},body:body&&JSON.stringify({operation:randomUUID(),...body})});
        assert.equal(res.status,status,'SCC HTTP '+res.status+' expected '+status);
        return res.json();
    }
    const list=async u=>(await api(u,'bulletins')).items;
    const count=(u,n)=>until(async()=>(await list(u)).length===n);
    try{
        await publish(null,403,service);
        await publish({title:'Unauthorized'},403,randomUUID());
        assert.equal((await fetch(origin+'/feed/P01',{headers:{Authorization:'Bearer '+admin}})).status,403);
        const base={title:'Synthetic campaign',theme:'coins',ribbon:'piggy',state:'published'};
        await publish({...base,details:'javascript:alert(1)'},400);
        await publish({...base,theme:'https://unknown.invalid/img'},400);
        await browser({...ctx,scenario:async device=>{
            const owner=await device(a),manager=await device(a,true),self=await device(b,true);
            const visible=(p,label)=>p.wait('document.querySelector(".campaign-title")?.textContent==='+JSON.stringify(label),'campaign '+label);
            const fallback=p=>p.wait('document.querySelector(".ad-scene")&&!document.querySelector(".campaign-title")','local fallback');
            await owner.cmd('Page.navigate',{url:origin});
            await owner.wait('document.querySelector("#login input")','Control Center');
            await owner.evaluate('document.querySelector("#login input").focus()');
            await owner.cmd('Input.insertText',{text:admin});
            await owner.evaluate('document.querySelector("#login button").click()');
            await owner.wait('!document.querySelector("#workspace").hidden','Super Admin session');
            await owner.evaluate('document.querySelector("[name=title]").value="Synthetic campaign";document.querySelector("[value=published]").click()');
            await owner.wait('document.querySelector("#list button")','published');
            await capture(owner,'scc-management');
            await visible(manager,base.title);
            await visible(self,base.title);
            await capture(manager,'global-admin');
            await capture(self,'global-member');
            const version=await self.evaluate('document.querySelector(".dash-panel").dataset.uiVersion');
            assert.equal(version,(await publish()).version);
            await owner.evaluate('document.querySelector("#version").focus()');
            await capture(owner,'universal-version');
            let row=(await publish()).items[0];
            await count(c,1);
            const other=await Committee.findOne({name:'second'});
            const fresh=await User.create({name:'Synthetic new user',username:'newmember',role:'Member',
                committee:other._id,password:(await User.findById(member.id).select('+password')).password});
            const newAuth=await login(fresh);
            await count(newAuth,1);
            const edit=async changes=>row=await publish({...row,...changes,operation:randomUUID()});
            await publish(row,409);
            await self.network(true);
            await self.wait('!navigator.onLine','offline');
            await edit({title:'Synthetic revision'});
            await visible(manager,row.title);
            await self.network(false);
            await visible(self,row.title);
            await edit({committees:[group.id],roles:['Member'],title:'Synthetic scoped'});
            await visible(self,row.title);
            await fallback(manager);
            await count(c,0);
            await count(newAuth,0);
            await edit({state:'unpublished'});
            await fallback(self);
            await edit({roles:['Admin','Member'],committees:[],state:'published',start:Date.now()+1400,end:Date.now()+4400});
            await count(a,0);
            await visible(manager,row.title);
            await fallback(manager);
            await count(a,0);
            await edit({start:0,end:null,title:'Synthetic return'});
            await visible(manager,row.title);
            console.log('PASS real SCC UI, two committees, new Member, auth, edit, targeting, reconnect, schedule, expiry, unpublish');
            const announcement=await publish({...base,kind:'scc',title:'Synthetic maintenance',body:'Test only'});
            await self.wait('document.querySelector(".dash-notice")?.innerText.includes("Synthetic maintenance")','SCC priority');
            const official={title:'Synthetic committee',body:'Test only',operation:randomUUID()};
            await api(b,'bulletins/committee',official,403);
            await api(a,'bulletins/committee',official,201);
            await api(a,'bulletins/committee',official,409);
            await count(c,2);
            for(const p of [self,manager]){
                await p.wait('document.querySelector(".dash-notice")?.innerText.includes("Synthetic committee")','committee priority');
                await p.evaluate('document.querySelector(".notice-actions button").click()');
                await p.wait('document.querySelector(".dash-notice")?.innerText.includes("Synthetic maintenance")','restore announcement');
            }
            await self.evaluate('document.querySelector(".notice-actions button").click()');
            await visible(self,row.title);
            await publish({...announcement,state:'unpublished',operation:randomUUID()});
            await visible(manager,row.title);
            const d=(await api(b,path)).deposits[0];
            const review={targetType:'DEPOSIT',category:'PRINCIPAL_REPAYMENT',targetId:d._id,sourceRevision:0,
                reason:'Synthetic reason',proposedAmount:decimal(cents(d.receipt.repayment)+1234n),operationId:randomUUID()};
            await api(c,'corrections',review,404);
            await api(voter,'corrections',review,403);
            await go(self,'/history');
            await self.wait('document.querySelector(".open-receipt")','receipt');
            await self.evaluate('document.querySelector(".open-receipt").click()');
            assert.equal(await self.evaluate('!!document.querySelector("[name=proposal]")'),false);
            await go(manager,'/history');
            await manager.wait('document.querySelector(".open-receipt")','Admin history');
            await manager.evaluate('[...document.querySelectorAll(".open-receipt")].find(x=>x.innerText.includes("member")).click()');
            await manager.wait('document.querySelector("[name=proposal]")','Admin correction form');
            await manager.evaluate(`(()=>{
                const f=document.querySelector("[name=proposal]").form;
                f.closest("details").open=true;
                f.elements.category.value="PRINCIPAL_REPAYMENT";
                f.elements.proposal.value="${review.proposedAmount}";
                f.elements.reason.value="Synthetic reason";
                f.requestSubmit();
            })()`);
            await manager.wait('document.querySelector("form button")?.textContent.endsWith("Submit request")','preview');
            await manager.evaluate('document.querySelector("[name=proposal]").form.requestSubmit()');
            await manager.wait('document.body.innerText.includes("Pending Member votes")','submitted');
            await go(manager,'/');
            await manager.wait('document.querySelector(".dash-notice")?.innerText.includes("Deposit correction")','pending review');
            await capture(manager,'correction');
            await api(b,'corrections',review,403);
            await api(a,'corrections',{...review,state:'approved'},400);
            await api(a,'deposits/'+d._id,undefined,409,'DELETE');
            assert.equal((await api(c,'corrections')).rows.length,0);
            assert.ok((await api(voter,'corrections')).rows[0].canVote);
            const rows=(await api(a,'corrections')).rows;
            assert.equal(rows.length,1);
            assert.equal(rows[0].state,'PENDING');
            assert.equal(rows[0].required,3);
            assert.equal(await manager.evaluate('document.querySelector(".correction-actions button")===null'),true);
            assert.deepEqual((await api(b,path)).deposits[0].receipt,d.receipt);
            await manager.evaluate('document.querySelector(".notice-actions a").click()');
            await manager.wait('document.body.innerText.includes("Synthetic reason")','admin review');
            await capture(manager,'review');
            await go(manager,'/');
            await go(self,'/');
            await self.wait('document.querySelector(".correction-actions button")?.textContent.endsWith("Approve")','affected voter');
            for(const width of [320,360,1280,390]){
                await self.cmd('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<700});
                await self.wait('innerWidth==='+width,'correction viewport');
                assert.ok(await self.evaluate(`(()=>{
                    const panel=document.querySelector('.dash-notice'),button=panel.querySelector('.correction-actions button');
                    return panel.scrollWidth<=panel.clientWidth && panel.getBoundingClientRect().height===211 &&
                        button.getBoundingClientRect().bottom<=panel.getBoundingClientRect().bottom;
                })()`),'correction layout '+width);
                await capture(self,'correction-vote-'+width);
            }
            const approve=async u=>{
                const item=(await list(u)).find(n=>n.kind==='correction');
                return api(u,'corrections/'+item.id+'/decision',{action:'approve',revision:item.revision,operationId:randomUUID()});
            };
            await self.evaluate('document.querySelector(".correction-actions button").click()');
            await self.wait('document.querySelector(".correction-actions button").textContent.endsWith("Confirm approve")','confirm vote');
            await self.evaluate('document.querySelector(".correction-actions button").click()');
            await manager.wait('document.body.innerText.includes("1/3 approvals")','one approval');
            await self.network(true);
            await self.wait('!navigator.onLine','offline before second vote');
            await approve(voter);
            await manager.wait('document.body.innerText.includes("2/3 approvals")','two approvals');
            await self.network(false);
            await self.wait('document.body.innerText.includes("2/3 approvals")','vote recovery');
            const approved=await approve(third);
            assert.equal(approved.state,'APPROVED');
            assert.equal((await api(b,path)).deposits[0].adjustedReceipt,undefined);
            await manager.wait('document.querySelector(".notice-actions a")?.textContent.endsWith("Review & apply")','Apply link');
            await manager.evaluate('document.querySelector(".notice-actions a").click()');
            await manager.wait('document.querySelector(".correction-actions button")?.textContent.endsWith("Apply correction")','Apply button');
            await manager.evaluate('document.querySelector(".correction-actions button").click()');
            await manager.wait('document.querySelector(".correction-actions button")?.textContent.endsWith("Confirm apply")','Apply confirmation');
            await manager.evaluate('document.querySelector(".correction-actions button").click()');
            await manager.wait('document.body.innerText.includes("APPLIED")','Admin applied');
            await go(manager,'/');
            await visible(manager,row.title);
            await visible(self,row.title);
            await capture(self,'restored');
            await go(self,'/history');
            await self.wait('document.querySelector(".open-receipt")?.innerText.includes("Corrected")','corrected record');
            await self.evaluate('document.querySelector(".open-receipt").click()');
            await self.wait('document.body.innerText.includes("Original receipt below")','immutable original');
            await capture(self,'corrected-receipt');
            await go(manager,'/history?review=all');
            await manager.wait('document.body.innerText.includes("APPLIED")','applied history');
            await manager.evaluate('document.querySelector("article details").open=true');
            await capture(manager,'correction-audit');
            await go(manager,'/');
            await visible(manager,row.title);
            console.log('PASS affected Member UI vote, four widths, offline vote count, corrected history and SCC restoration');
            const notice=await Notification.create({user:member.id,committee:group.id,type:'system',title:'Test notice',body:'Synthetic'});
            const saved=(await list(b)).find(n=>n.id===notice.id);
            assert.ok(saved);
            await api(a,'bulletins/read',saved,404);
            await api(b,'bulletins/read',saved,200);
            assert.ok((await Notification.findById(notice.id)).readAt);
            server.closeAllConnections();
            await fallback(manager);
            await visible(manager,row.title);
            console.log('PASS SCC recovery, notification priority, read scope, correction history and immutable deposit');
            const created=await api(c,'committees',{name:'Synthetic future committee',duration:1},201);
            const future={...c,scope:created.committee._id};
            assert.equal((await list(future))[0].title,row.title);
            const additional=await publish({...base,title:'Synthetic first',order:-5});
            await count(future,2);
            assert.deepEqual((await list(future)).map(p=>p.id),[additional.id,row.id]);
            await publish({...additional,operation:randomUUID(),products:['P06','P07']});
            await count(future,1);
            await api({...b,scope:future.scope},'bulletins',undefined,403);
            console.log('PASS future committee, ordering, other product exclusion and scoped access');
            const date=new Date(Date.now()+19800000).toISOString().slice(0,10);
            await api(a,'committee/expenses',{operationId:randomUUID(),date,amount:'20.03',
                category:'Synthetic expense',purpose:'Office'},201);
            for(const page of [manager,self]){
                await go(page,'/history?expenses=1');
                await page.wait('document.body.innerText.includes("Synthetic expense")','expense visible');
            }
            assert.equal(await self.evaluate('!!document.querySelector("[name=proposal]")'),false);
            await manager.evaluate(`(()=>{
                const f=document.querySelector('[name=proposal]').form;
                f.closest('details').open=true;
                f.elements.proposal.value='10.01';
                f.elements.reason.value='Synthetic expense correction';
                f.requestSubmit();
            })()`);
            await manager.wait('document.querySelector("fieldset button")?.textContent.endsWith("Submit request")','expense preview');
            await manager.evaluate('document.querySelector("[name=proposal]").form.requestSubmit()');
            await manager.wait('document.body.innerText.includes("Pending Member votes")','expense request submitted');
            await approve(b);
            await approve(voter);
            const approvedExpense=await approve(third);
            assert.equal(approvedExpense.state,'APPROVED');
            await api(a,'corrections/'+approvedExpense.id+'/apply',{revision:approvedExpense.revision,operationId:randomUUID(),confirm:true});
            for(const page of [manager,self]){
                await page.wait('document.body.innerText.includes("20.03")&&document.body.innerText.includes("10.01")','live expense history');
            }
            await self.wait('document.body.innerText.includes("Your original share")','Member expense projection');
            console.log('PASS Admin expense preview, scoped live history, original Member share preserved');
        }});
    }finally{
        stop();
        server.closeAllConnections();
        await new Promise(done=>server.close(done));
    }
}
