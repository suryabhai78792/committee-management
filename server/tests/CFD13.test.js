import {browser} from './m29Devices.mjs';
import {verifyCalculation} from './calculationReview.mjs';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const out=name=>resolve(process.argv[3],'..',name);
async function capture(p,name){
    const {cssContentSize}=await p.cmd('Page.getLayoutMetrics');
    const {data}=await p.cmd('Page.captureScreenshot',{captureBeyondViewport:true,clip:{...cssContentSize,scale:1}});
    writeFileSync(out(name+'.png'),Buffer.from(data,'base64'));
    const styles=await p.evaluate(`[...document.querySelectorAll('main .card,.section-head,.modal,.cream,.bill-row,.bill-row>*')].map(el=>{
        const s=getComputedStyle(el);
        return [el.className,el.getBoundingClientRect().toJSON(),s.borderRadius,s.backgroundColor,s.padding,s.margin,s.font,s.boxShadow,s.transition]
    })`);
    writeFileSync(out(name+'.json'),JSON.stringify(styles));
}
async function go(p,path){
    await p.evaluate(`history.pushState({},'',${JSON.stringify(path)});dispatchEvent(new PopStateEvent('popstate'))`);
}
async function baseline(ctx){
    await browser({...ctx,scenario:async device=>{
        for(const user of [ctx.a,ctx.b]){
            const p=await device(user,true);
            await capture(p,'before-'+user.user.role);
            if(user===ctx.a){
                await go(p,'/deposit');
                await p.wait('document.body.innerText.includes("Add record")','deposit');
                await p.evaluate('[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Add record")).click()');
                await p.wait('document.querySelector(".modal")','form');
                await capture(p,'before-form');
            }
        }
    }});
}
export async function run(ctx){
    if(process.argv.includes('--installment-lock'))return (await import('./installmentLock.mjs')).verify(ctx,go);
    if(process.argv.includes('--language-routes')){
        const {routes}=await import('./displayLock.mjs');
        return browser({...ctx,scenario:device=>routes(ctx,device,go)});
    }
    if(process.argv.includes('--uir13'))return (await import('./uir13.mjs')).compare(ctx,go);
    if(process.argv.includes('--owner-review'))return (await import('./ownerReview.mjs')).review(ctx);
    if(process.argv.includes('--release-safety'))return (await import('./releaseSafety.mjs')).verify(ctx);
    if(process.argv.includes('--queue'))return (await import('./verifyFinancialQueue.mjs')).verifyQueue(ctx,go);
    if(process.argv.includes('--exit-audit'))return (await import('./exitAudit.mjs')).run(ctx);
    if(process.argv.includes('--before'))return baseline(ctx);
    return check(ctx);
}
import {randomUUID} from 'node:crypto';
import {Committee,Deposit,Loan,Approval,Assessment,Transaction,User} from '../models/index.js';
import {period,day} from '../controllers/accounting.js';
import mongoose from 'mongoose';

const operation=body=>({...body,operationId:randomUUID()});
async function fixtureLoan(data){
    const loan=await Loan.create(data);
    await Transaction.create({committee:loan.committee,member:loan.member,resourceId:loan._id,
        type:'loan',amount:loan.principal,effectiveAt:loan.issuedAt});
}
async function check(ctx){
    const {api,a,b,c,member,group,login}=ctx;
    const now=new Date(),p=period(now),start=p-4;
    const dueDay=Math.max(5,Math.min(day(now)-3,28));
    await api(a,'committees',{name:'No duration'},400);
    await api(a,'committees',{name:'Bad',duration:4},400);
    await api(a,'deposits',operation({member:member.id}),409);
    await Committee.updateOne({_id:group.id},{$set:{duration:2,startedAt:new Date(Date.UTC(Math.floor(start/12),start%12,1)),
        dueDay,financeRevision:0,electorateVersion:0,openingCash:0,liabilities:0,policies:[{from:start,rate:2,daily:10}]}});
    await User.updateOne({_id:member.id},{$set:{monthlyInstallment:1000}});
    const extra=[];
    const original=await User.findById(member.id).select('+password');
    for(let i=0;i<4;i++)extra.push(await User.create({name:'Synthetic '+i,username:'test'+i,
        committee:group.id,role:'Member',monthlyInstallment:i===0?50000:1000,password:original.password}));
    const v1=await login(extra[0]),v2=await login(extra[1]);
    if(process.argv.includes('--display-edges')){
        await Committee.updateOne({_id:group.id},{$set:{dueDay:Math.max(5,Math.min(day(now),28)),policies:[{from:start,rate:2,daily:0}]}});
        for(const [user,m,principal] of [[extra[0],p,15000],[extra[1],p-1,98765432]]){
            await fixtureLoan({committee:group.id,member:user.id,principal,
                issuedAt:new Date(Date.UTC(Math.floor(m/12),m%12,1)),approvalId:new mongoose.Types.ObjectId()});
        }
        const {edges}=await import('./displayLock.mjs');
        return browser({...ctx,scenario:device=>edges(device,api,v1,v2)});
    }
    if(process.argv.includes('--profit')){
        const {verifyProfit}=await import('./verifyProfit.mjs');
        return verifyProfit(ctx,{extra,v1,v2,p,fixtureLoan,go});
    }
    const old=p-3;
    await fixtureLoan({committee:group.id,member:member.id,principal:10000,issuedAt:new Date(Date.UTC(Math.floor(old/12),old%12,2)),approvalId:new mongoose.Types.ObjectId()});
    const overview=id=>api(a,'loans/overview?member='+id);
    const bill=(await overview(member.id)).bill;
    assert.equal(bill.arrears.length,2);
    const memberQuote=(await api(b,'summary')).dashboard.member.nextInstallment;
    assert.ok(memberQuote);
    for(const key of ['month','installment','basis','rate','charge','arrears','previous','daily','late','fine','minimum']){
        assert.deepEqual(memberQuote[key],bill[key],key);
    }
    console.log('PASS Member and Admin payable calculation parity');
    assert.equal(bill.minimum,(1600+bill.late*10)+'.00');
    const payment=(q,actual)=>operation({member:q.member,principal:q.principal,period:q.period,day:q.day,minimum:q.minimum,actual});
    const body=payment(bill,Number(bill.minimum)+500);
    await api(b,'deposits',body,403);
    await api({...c,scope:group.id},'summary',undefined,403);
    await api(a,'deposits',payment(bill,100),400);
    await api(a,'deposits',payment(bill,50000),400);
    const create=Transaction.create;
    try{
        Transaction.create=async()=>{throw Error('Synthetic audit interruption')};
        await api(a,'deposits',body,500);
    }finally{Transaction.create=create}
    assert.equal(await Deposit.countDocuments(),0);
    const daily=async()=>(await api(a,'summary')).dashboard.daily;
    assert.equal((await daily()).today,'0.00');
    assert.equal(await Assessment.countDocuments({paidBy:{$ne:null}}),0);
    assert.equal((await Loan.findOne()).repaid,0);
    const [one,two]=await Promise.all([api(a,'deposits',body),api(a,'deposits',body)]);
    assert.equal(one.receipt.id,two.receipt.id);
    assert.equal((await daily()).today,one.receipt.total);
    assert.equal(one.receipt.remaining,'9500.00');
    assert.equal(await Assessment.countDocuments({paidBy:one.receipt.id}),3);
    await api(a,'deposits',operation(body),409);
    const path='deposits?year='+Math.floor(p/12)+'&month='+(p%12+1);
    assert.equal((await api(b,path)).deposits[0].receipt.id,one.receipt.id);
    assert.equal((await api(a,path)).deposits.length,1);
    assert.equal((await api(v1,path)).deposits.length,0);
    await api(a,'committee',{name:'Updated',rate:3,daily:15},403,'PUT');
    assert.equal((await Committee.findById(group.id)).name,group.name);
    await api(a,'committee',{rate:3,daily:15},200,'PUT');
    console.log('PASS direct committee rename denied; financial policy update allowed');
    assert.deepEqual((await api(b,path)).deposits[0].receipt,one.receipt);
    const dashboard=(await api(b,'summary')).dashboard;
    assert.equal(dashboard.member.count,1);
    assert.ok(dashboard.member.nextInstallment);
    const next=dashboard.member.nextInstallment;
    assert.equal(next.installment,'1000.00');
    assert.equal(next.basis,'9500.00');
    assert.equal(next.rate,3);
    assert.equal(next.charge,'285.00');
    assert.equal(next.fine,'0.00');
    assert.equal(next.minimum,'1285.00');
    assert.deepEqual(next.arrears,[]);
    console.log('PASS next installment projected after current payment');
    assert.equal(dashboard.member.payable,next.minimum);
    assert.equal(dashboard.member.status,'Paid');
    console.log('PASS paid installment is not payable again');
    assert.equal(dashboard.daily,undefined);
    assert.equal(dashboard.member.charge,next.charge);
    console.log('PASS A01, deposit rollback, replay, immutable receipt, opening principal, tenant and member scope');
    if(process.argv.includes('--dashboard'))return (await import('./dashboardReview.mjs')).verify(ctx,p,v1);
    if(process.argv.includes('--preview'))return (await import('./previewReview.mjs')).review(ctx,p,go);
    if(process.argv.includes('--corrections')){
        const {verifyCorrections}=await import('./verifyCorrections.mjs');
        const review=process.argv.includes('--display-receipts')
            ?async deposit=>(await import('./displayLock.mjs')).receipts(ctx,deposit,extra[3],go,browser)
            :undefined;
        return verifyCorrections(ctx,{path,v1,v2,extra,p,receipt:one.receipt,review});
    }
    if(process.argv.includes('--publications')){
        const {verifyDelivery}=await import('./delivery.mjs');
        const funding=(await overview(extra[0].id)).bill;
        await api(a,'deposits',payment(funding,funding.minimum));
        return verifyDelivery(ctx,path,v1,capture,go,v2);
    }
    const borrower=extra[2].id;
    const request=amount=>operation({member:borrower,amount});
    await api(a,'loans/request',request(500),400);
    const capital=(await overview(extra[0].id)).bill;
    await api(a,'deposits',payment(capital,capital.minimum));
    if(process.argv.includes('--expenses')){
        const {verifyExpenses}=await import('./verifyExpenses.mjs');
        return verifyExpenses(ctx,extra,p);
    }
    const createRequest=()=>api(a,'loans/request',request(900),201);
    const first=process.argv.includes('--panel')?await panel(ctx,v1,createRequest):await createRequest();
    const vote=(u,req,status=200)=>api(u,'loans/vote',operation(req),status);
    await vote(a,first,403);
    await vote(await login(extra[2]),first,403);
    if(!process.argv.includes('--panel'))await vote(v1,first);
    await vote(v1,first,409);
    assert.equal((await overview(borrower)).info.request.votes,1);
    const second=await api(a,'loans/request',request(1000),201);
    await vote(v2,first,404);
    assert.equal((await overview(borrower)).info.request.votes,0);
    const issue=()=>operation({...second,member:borrower,amount:'1000.00'});
    await api(a,'loans',issue(),409);
    if(process.argv.includes('--panel')){
        await browser({...ctx,scenario:async device=>{
            const page=await device(a,true);
            await go(page,'/deposit');
            await page.wait('document.body.innerText.includes("Add record")','deposit navigation');
            assert.equal(await page.evaluate('document.body.innerText.includes("Distribute Loan")'),false);
            await go(page,'/members');
            await page.wait('document.querySelector(".member-row")','borrower list');
            await page.evaluate('document.querySelector(\'[aria-label="Actions for Synthetic 2"]\').click()');
            await page.wait('document.querySelector(".context-menu button:last-child")?.textContent.endsWith("Member Details")','Member Details');
            await page.evaluate('document.querySelector(".context-menu button:last-child").click()');
            const button='[...document.querySelectorAll(".loan-actions button")].find(b=>b.innerText.includes("Distribute Loan"))';
            await page.wait(button+'?.disabled===true','not yet approved');
            await vote(v1,second);
            await page.wait(`[...document.querySelectorAll('.loan-actions p')].some(p=>
                p.innerText.includes('1/2') && p.querySelector('[lang=en]')?.textContent==='approvals'
                && p.querySelector('[lang=hi]')?.textContent==='स्वीकृतियाँ')`,'first vote');
            assert.ok(await page.evaluate(button+'.disabled'));
            await vote(v2,second);
            await page.wait(button+'?.disabled===false','threshold reached');
            await capture(page,'loan-ready');
            console.log('PASS distribution only in Member Details, disabled until 2/4');
        }});
    }else await Promise.all([vote(v1,second),vote(v2,second)]);
    assert.equal((await overview(borrower)).info.request.ready,true);
    assert.equal((await api(b,'loans/overview')).notices.length,0);
    assert.equal(await Loan.countDocuments({member:borrower}),0);
    const raced=await Promise.allSettled([api(a,'loans',issue(),201),api(a,'loans',issue(),201)]);
    assert.equal(raced.filter(v=>v.status==='fulfilled').length,1);
    assert.match(raced.find(v=>v.status==='rejected').reason.message,/HTTP 409/);
    assert.equal(await Loan.countDocuments({member:borrower}),1);
    const q=(await overview(borrower)).bill;
    assert.equal(q.charge,'0.00');
    await api(a,'deposits',payment(q,Number(q.minimum)+1000));
    const collection=await daily();
    assert.equal(collection.issued,'1000.00');
    assert.equal(Number(collection.latest),Number(q.minimum)+1000);
    assert.equal(Number(collection.earlier),Number(one.receipt.total)+Number(capital.minimum));
    assert.equal(Number(collection.available),Number(collection.today)-1000);
    assert.match((await overview(borrower)).info.reason,/repayment/);
    const report=(await api(a,'summary?year='+Math.floor(p/12)+'&month='+(p%12+1))).dashboard;
    assert.equal(report.report.annual[p%12].outstanding,'9500.00');
    console.log('PASS voting 2/4, duplicate and borrower rejection, changed amount, insufficient funds, race, same-month exemption, cooling');
    if(!process.argv.includes('--api'))await visual(ctx,extra);
    const assessment={period:p,operationId:'monthly-assessment-'+p};
    await api(a,'assessments',assessment);
    const count=await Assessment.countDocuments();
    await api(a,'assessments',assessment);
    assert.equal(await Assessment.countDocuments(),count);
    await api(a,'committee/settle',operation({}),409);
    const voterChange=await api(a,'loans/request',operation({member:extra[0].id,amount:100}),201);
    await api(a,'members/'+extra[1].id,{active:false},200,'PUT');
    await vote(v2,voterChange,401);
    await vote(b,voterChange,409);
    await api(a,'members/'+extra[1].id,{active:true},200,'PUT');
    // Shift only the synthetic start date to enter maturity after all fixture transactions.
    const anniversary=new Date();
    anniversary.setUTCFullYear(anniversary.getUTCFullYear()-1);
    await Committee.updateOne({_id:group.id},{$set:{duration:1,startedAt:anniversary}});
    const pending=await api(a,'committee/settle',operation({}));
    assert.equal(pending.rows.find(r=>String(r.member)===member.id).status,'pending');
    assert(pending.rows.every(r=>r.status!=='closed'));
    await api(a,'loans/request',request(100),409);
    console.log('PASS assessment replay, electorate change, maturity and pending settlement');
}
async function panel(ctx,voter,createRequest){
    let request;
    await browser({...ctx,scenario:async device=>{
        const page=await device(voter,true);
        await page.evaluate('document.querySelector(".ad-face").focus()');
        await page.cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight'});
        await page.wait('document.querySelector(".piggy")','second slide');
        request=await createRequest();
        await page.wait('document.querySelector(".dash-notice .primary")','live priority');
        await capture(page,'vote');
        const [x,y]=await page.evaluate(`(()=>{
            const r=document.querySelector('.dash-notice .primary').getBoundingClientRect();
            return [r.x+r.width/2,r.y+r.height/2];
        })()`);
        assert.equal(await page.evaluate('document.querySelectorAll(".dash-panel button").length'),1);
        await page.cmd('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
        await page.cmd('Input.dispatchMouseEvent',{type:'mouseMoved',x:x+18,y,buttons:1});
        await page.cmd('Input.dispatchMouseEvent',{type:'mouseReleased',x:x+18,y,button:'left',clickCount:1});
        assert.equal(await page.evaluate('document.querySelector(".dash-notice .primary")?.disabled'),false);
        await page.cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        await page.cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await page.wait('document.querySelector(".piggy") && !document.querySelector(".dash-notice")','restore selection');
        console.log('PASS live Member approval and restoration');
    }});
    return request;
}

async function panelLayout(page){
    const evaluate=script=>page.evaluate(script);
    async function cleanPanel(){
        assert.ok(await evaluate(`(()=>{
            const panel=document.querySelector('.dash-panel');
            return !panel.querySelector('button,.ad-controls,.ad-count,.lucide') &&
                !/[0-9]|swipe|tap|arrow|[←→↑↓]/i.test(panel.innerText);
        })()`),'gesture-only advertisement');
    }
    const swipe=async(dx,dy)=>{
        const y=await evaluate('document.querySelector(".dash-panel").getBoundingClientRect().top+24');
        for(const [type,touchPoints] of [['touchStart',[{x:120,y}]],['touchMove',[{x:120+dx,y:y+dy}]],['touchEnd',[]]])
            await page.cmd('Input.dispatchTouchEvent',{type,touchPoints});
    };
    for(const width of [320,360,390,768,1280]){
        await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:width<700});
        await page.wait('innerWidth==='+width,'viewport '+width);
        const sizes=await evaluate(`(()=>{
            const rect=s=>document.querySelector(s).getBoundingClientRect(),r=rect('.dash-panel');
            return [r.x,r.width,r.height,r.top-rect('.topbar').bottom,document.documentElement.scrollWidth,rect('.daily').top>r.bottom]
        })()`);
        const usable=await evaluate('document.documentElement.clientWidth');
        console.log('Panel dimensions',width,usable,JSON.stringify(sizes));
        assert.deepEqual(sizes,[0,usable,211,0,usable,true]);
        await cleanPanel();
        await capture(page,'expanded-'+width);
        await swipe(-50,-49);
        assert.ok(await evaluate('document.querySelector(".dash-panel[data-open=true] .coins")!==null'));
        await swipe(0,60);
        await swipe(72,0);
        await page.wait('document.querySelector(".dash-panel[data-open=true] .piggy")','right expanded');
        await cleanPanel();
        if(width===390)await capture(page,'expanded-piggy');
        await swipe(-75,0);
        await page.wait('document.querySelector(".coins")','left expanded');
        await swipe(-75,0);
        await page.wait('document.querySelector(".piggy")','horizontal expanded');
        await swipe(0,-52);
        await page.wait('document.querySelector(".dash-panel").offsetHeight===65 && document.querySelector(".piggy")','collapse');
        await capture(page,'ribbon-'+width);
        await cleanPanel();
        await swipe(0,-52);
        await swipe(-75,0);
        await page.wait('document.querySelector(".dash-panel[data-open=false] .coins")','left collapsed');
        await cleanPanel();
        if(width===390)await capture(page,'ribbon-coins');
        await swipe(72,0);
        await page.wait('document.querySelector(".dash-panel[data-open=false] .piggy")','right collapsed');
        await swipe(72,0);
        await page.wait('document.querySelector(".dash-panel").offsetHeight===65 && document.querySelector(".coins")','horizontal collapsed');
        await swipe(0,60);
        await page.wait('document.querySelector(".dash-panel").offsetHeight===211','swipe expand');
        await evaluate('document.querySelector(".ad-face").focus()');
        await page.cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowUp'});
        await page.wait('document.querySelector(".dash-panel").offsetHeight===65','keyboard collapse');
        await page.cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowLeft'});
        await page.wait('document.querySelector(".piggy")','keyboard previous');
        await page.cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight'});
        await page.wait('document.querySelector(".coins")','keyboard next');
        await page.cmd('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowDown'});
        await page.wait('document.querySelector(".dash-panel").offsetHeight===211','keyboard expand');
        await swipe(0,-52);
        await page.wait('document.querySelector(".dash-panel").offsetHeight===65','collapse before tap');
        // A stationary tap has no move event. Target the settled ribbon itself.
        const point=await evaluate(`(()=>{const face=document.querySelector(".ad-face");
            const r=face.getBoundingClientRect();const x=r.left+r.width/2,y=r.top+r.height/2;
            return face.contains(document.elementFromPoint(x,y))?{x,y}:null})()`);
        assert.ok(point,'ribbon tap target '+width);
        await page.cmd('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
        await page.cmd('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await page.wait('document.querySelector(".dash-panel").offsetHeight===211','tap ribbon');
        console.log('PASS panel '+width);
    }
    await page.cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".ad-scene i")).animationName'),'none');
    await page.cmd('Emulation.setEmulatedMedia',{features:[]});
    await page.cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
}

async function visual(ctx,extra){
    const {group,a,b,member,api}=ctx;
    const p=period(new Date());
    for(const [index,age] of [[3,3],[1,2]]){
        const issue=p-age;
        await fixtureLoan({committee:group.id,member:extra[index].id,principal:10000,
            issuedAt:new Date(Date.UTC(Math.floor(issue/12),issue%12,2)),approvalId:new mongoose.Types.ObjectId()});
    }
    await User.updateOne({_id:extra[1].id},{$set:{monthlyInstallment:98765432.12}});
    const widths=[320,360,390,768,1280];
    const click=(page,selector)=>page.evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
    async function layout(page,name){
        await page.wait('document.querySelector(".calculation")',name);
        for(const width of widths){
            await page.cmd('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:width<700});
            await page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
            const key=name+'-'+width;
            if(/^(admin|member|zero)-/.test(name)){
                const {receiptLanguage}=await import('./displayLock.mjs');
                await receiptLanguage(page,key,name.includes('-both')?'both':'en');
            }
            const groups=name.startsWith('zero-')?[]:['arrears'];
            if(/^(next-installment|dynamic-padding)/.test(name))groups.push('deductions');
            await verifyCalculation(page,key,groups,name.includes('-both')?'both':'en',
                width===390 && !name.startsWith('dynamic-'));
            await capture(page,key);
            await page.evaluate('document.querySelector(".calculation").scrollIntoView({block:"center",behavior:"instant"})');
            await page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
            const part=await page.cmd('Page.captureScreenshot',{captureBeyondViewport:false});
            writeFileSync(out(key+'-detail.png'),Buffer.from(part.data,'base64'));
            const checks=await page.evaluate(`(()=>{
                const rect=e=>e.getBoundingClientRect();
                const all=s=>[...document.querySelectorAll('.calculation '+s)];
                const parent=document.querySelector('.calculation'),cream=all('.cream')[0];
                const equal=values=>Math.max(...values)-Math.min(...values)<1;
                const sub=all('.subtotal')[0];
                const checks={
                  fit:document.documentElement.scrollWidth<=innerWidth && all('.bill-row').every(e=>e.scrollWidth<=e.clientWidth),
                  rounded:parseFloat(getComputedStyle(parent.closest('.card')).borderRadius)>0,
                  left:equal(all('.dual').map(e=>rect(e).left)),
                  right:equal(all('.value').map(e=>rect(e).right))
                };
                if(cream){
                    const s=getComputedStyle(cream);
                    checks.cream=s.backgroundColor==='rgb(255, 240, 219)' && s.padding==='0px' && s.margin==='0px' && s.borderRadius==='0px';
                    const wall=parent.closest('.card');
                    const border=getComputedStyle(wall);
                    const left=rect(cream).left-rect(wall).left-parseFloat(border.borderLeftWidth);
                    const right=rect(wall).right-parseFloat(border.borderRightWidth)-rect(cream).right;
                    checks.gaps={left,right};
                    checks.flush=left===0 && right===0;
                    if(parent.classList.contains('embedded-calculation')){
                        const body=getComputedStyle(parent.parentElement);
                        checks.padding=['Left','Right'].every(side=>
                            border['padding'+side]===border.getPropertyValue('--card-padding').trim() &&
                            body['padding'+side]===body.getPropertyValue('--card-content-inline').trim());
                    }
                    checks.middle=equal(all('.sub').map(e=>rect(e).right));
                    checks.carry=sub.querySelector('.sub').textContent===sub.querySelector('.value').textContent;
                    checks.connector=getComputedStyle(sub.querySelector('.dash')).borderBottomStyle==='dashed';
                    checks.baseline=equal(['.sub','.value','.dual'].map(k=>{
                       const el=sub.querySelector(k);const range=document.createRange();
                       range.selectNodeContents(el.firstChild);return range.getClientRects()[0].top;
                    }));
                }
                return checks;
            })()`);
            if(!name.startsWith('zero-'))assert.ok(checks.gaps,key+' missing cream region');
            writeFileSync(out(key+'-geometry.json'),JSON.stringify(checks));
            for(const [metric,ok] of Object.entries(checks))assert(ok,key+' '+metric);
        }
        console.log('PASS widths',name);
    }
    await browser({...ctx,scenario:async device=>{
        const admin=await device(a,true),self=await device(b,true);
        if(process.argv.includes('--dashboard-before')){
            await capture(admin,'baseline-admin');
            await capture(self,'baseline-member');
            return;
        }
        if(process.argv.includes('--panel')){
            await capture(admin,'after-admin');
            await capture(self,'after-member');
            await panelLayout(admin);
        }
        await admin.wait('document.querySelector(".daily button[aria-expanded=false] strong")?.innerText.includes("₹")','daily total');
        await click(admin,'.committee-balance button');
        await click(admin,'.daily button');
        await admin.wait('document.querySelectorAll(".daily .sub").length===3','daily details');
        for(const width of [...widths,390]){
            await admin.cmd('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:width<700});
            await verifyCalculation(admin,'daily-'+width,['today','deductions'],'both');
        }
        console.log('PASS daily alignment and full width');
        if(process.argv.includes('--next-installment')){
            for(const index of [1,3]){
                const account=await ctx.login(extra[index]);
                const member=(await api(account,'summary')).dashboard.member;
                const quote=member.nextInstallment;
                assert.ok(quote,'Unpaid member quote');
                assert.ok(quote.arrears.length>0,'Outstanding interest fixture');
                const unpaid=await device(account,true);
                for(const lang of ['both','en']){
                    if(lang==='en'){
                        await go(unpaid,'/settings/application/language');
                        await unpaid.wait('document.querySelector("select[aria-label=Language]")','language');
                        await unpaid.evaluate('(()=>{const el=document.querySelector("select[aria-label=Language]");el.value="en";el.dispatchEvent(new Event("change",{bubbles:true}))})()');
                        await go(unpaid,'/');
                    }
                    await unpaid.wait('document.querySelector(".next-installment button[aria-expanded=false]")','collapsed initially');
                    await click(unpaid,'.next-installment button');
                    await click(unpaid,'.committee-balance button');
                    await unpaid.wait('document.querySelector(".next-installment .embedded-calculation")','next installment');
                    await unpaid.wait('!!document.querySelector(".calculation [lang=hi]")==='+(lang==='both'),'calculation language');
                    const details=await unpaid.evaluate(`(()=>{
                        const card=document.querySelector('.next-installment');
                        return [card.querySelector('time').innerText,...Array.from(card.querySelectorAll('.calculation > .bill-row .value'),e=>e.innerText)];
                    })()`);
                    const due=new Date(member.dueAt);
                    const deadline=Number(member.dueAt.slice(8,10));
                    const start=new Date(+due-([10,15,20,25].includes(deadline)?5:4)*86400000);
                    const format=d=>d.toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata'});
                    const windowStart=format(start).slice(2)===format(due).slice(2)?format(start).slice(0,2):format(start);
                    assert.deepEqual(details,[windowStart+'..'+format(due),
                        ...[quote.installment,quote.charge,quote.fine,quote.minimum].map(v=>'₹'+Number(v).toLocaleString('en-IN',{minimumFractionDigits:Number(v)%1?2:0}))]);
                    await click(unpaid,'.next-installment button.section-head');
                    await unpaid.wait('document.querySelector(".next-installment .section-head[aria-expanded=false] strong")','collapsed payable');
                    assert.deepEqual(await unpaid.evaluate(`(()=>{const e=document.querySelector('.next-installment strong');return [e.innerText,getComputedStyle(e).color]})()`),[details.at(-1),'rgb(16, 117, 82)']);
                    await click(unpaid,'.next-installment button.section-head');
                    await unpaid.wait('document.querySelector(".next-installment .calculation")','reopened');
                    assert.equal(await unpaid.evaluate('document.querySelectorAll(".next-installment .cream .sub").length'),quote.arrears.length+1);
                    await layout(unpaid,'next-installment-'+index+'-'+lang);

                    for(const [outer,inner] of [[10,2],[20,5],[24,8]]){
                        await unpaid.evaluate(`(()=>{
                            const card=document.querySelector('.next-installment');
                            card.style.setProperty('--card-padding','${outer}px');
                            card.style.setProperty('--card-content-inline','${inner}px');
                        })()`);

                        await layout(unpaid,'dynamic-padding-'+outer+'-'+inner+'-'+index+'-'+lang);
                    }

                    await unpaid.evaluate(`(()=>{
                        const card=document.querySelector('.next-installment');
                        card.style.removeProperty('--card-padding');
                        card.style.removeProperty('--card-content-inline');
                    })()`);
                }
                await unpaid.close();
            }
            console.log('PASS Next Installment embedded calculation visual checks');
            return;
        }
        await click(admin,'.committee-balance button');
        await click(admin,'.daily button');
        for(const [page,n] of [[admin,5],[self,7]]){
            assert.equal(await page.evaluate('document.querySelectorAll(".category").length'),n);
            assert.equal(await page.evaluate('document.querySelectorAll(".category .card-content").length'),0);
            await page.evaluate('document.querySelectorAll(".category .section-head").forEach(button=>button.click())');
            await capture(page,'dashboard-'+n);
            await click(page,'.category button');
            await page.wait('document.querySelector(".category strong")','closed amount');
            assert.equal(await page.evaluate('document.querySelectorAll(".category .card-content").length'),n-1);
            await capture(page,'closed-'+n);
            await click(page,'.category button');
        }
        await go(admin,'/members');
        await admin.wait('document.querySelector(".member-row")','members');
        await admin.evaluate('document.querySelector(".member-row").dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true}))');
        await admin.wait('document.querySelector(".context-menu")','menu');
        await click(admin,'.context-menu button:last-child');
        await admin.wait('document.querySelectorAll(".loan-actions .category").length===2','admin personal cards');
        await capture(admin,'member-finance');
        await go(self,'/deposit');
        await self.wait('location.pathname!=="/deposit"','member denied');
        assert.equal(await self.evaluate('!!document.querySelector(".expense")'),false);
        await go(admin,'/deposit');
        await admin.wait('document.querySelector("[data-action=expense]")','expense');
        await click(admin,'[data-action=expense]');
        await admin.evaluate(`(()=>{
            const f=document.querySelector(".expense form");
            f.elements.amount.value="1.01";
            f.elements.category.value="Travel";
            f.elements.purpose.value="Synthetic trip";
            f.requestSubmit();
        })()`);
        await admin.wait('(()=>{const e=document.querySelector("[data-expense-result][role=status]");return !document.querySelector(".expense form") && !!e && e.textContent.includes("Expense posted") && e.textContent.includes("खर्च दर्ज हो गया")})()','expense posted');
        for(const page of [admin,self]){
            await go(page,'/history?expenses=1');
            await page.wait('document.body.innerText.includes("Synthetic trip")','expense history');
        }
        assert.ok(await self.evaluate('document.body.innerText.includes("आपका हिस्सा")'));
        console.log('PASS expense posting, history and role isolation');
        for(const lang of ['both','en']){
            for(const [page,role] of [[admin,'admin'],[self,'member']]){
                if(lang==='en'){
                    await go(page,'/settings/application/language');
                    await page.wait('document.querySelector("select[aria-label=Language]")','language');
                    await page.evaluate('(()=>{const el=document.querySelector("select[aria-label=Language]");el.value="en";el.dispatchEvent(new Event("change",{bubbles:true}))})()');
                }
                await go(page,'/history');
                await page.wait('document.querySelector(".open-receipt")','receipt history');
                await click(page,'.manual summary');
                assert.equal(await page.evaluate('document.querySelector(".manual h3").textContent'),role==='admin'?'Admin Manual Book':'Member Manual Book');
                await click(page,'.dates summary');
                await click(page,'.dates button');
                await page.wait('document.querySelector(".dates input").value && document.querySelector(".open-receipt")','today');
                await page.evaluate(`(()=>{const [a,b]=document.querySelectorAll('.dates input');
                    const set=(el,v)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}))};
                    const today=a.value;set(a,'2000-01-01');window.testRange=()=>set(b,today)})()`);
                await page.wait('!document.querySelector(".open-receipt")','date exclusion');
                await page.evaluate('window.testRange()');
                await page.wait('document.querySelector(".open-receipt")','inclusive range');
                console.log('PASS manual and dates',role,lang);
                if(role==='admin'){
                    await page.evaluate('[...document.querySelectorAll(".open-receipt")].find(x=>x.textContent.includes("Synthetic 0")).click()');
                    await layout(page,'zero-'+lang);
                    assert.equal(await page.evaluate('document.querySelectorAll(".cream").length'),0);
                    await click(page,'main button.primary');
                    await page.wait('document.querySelector(".open-receipt")','history back');
                }
                await page.evaluate('[...document.querySelectorAll(".open-receipt")].find(x=>x.textContent.includes("member")).click()');
                await layout(page,role+'-'+lang);
                assert.equal(await page.evaluate('!!document.querySelector(".calculation [lang=hi]")'),lang==='both');
            }
            await go(admin,'/deposit');
            await admin.wait('document.querySelector("main [data-action=add]:enabled")','add deposit');
            await click(admin,'main [data-action=add]');
            for(const [idx,n] of [[1,1],[3,2]]){
                await admin.wait('document.querySelector("main select")','member picker');
                await admin.evaluate(`(()=>{let el=document.querySelector('main select');el.value="${extra[idx].id}";el.dispatchEvent(new Event("change",{bubbles:true}))})()`);
                await admin.wait('document.querySelectorAll(".cream .sub").length==='+ (n+1),'arrears '+n);
                await layout(admin,'form-'+lang+'-'+n);
            }
        }
        const bill=(await api(a,'loans/overview?member='+extra[3].id)).bill;
        await admin.evaluate('document.querySelector("form input").focus()');
        await admin.wait(`(()=>{const s=getComputedStyle(document.querySelector('form input:focus'));
            return s.outlineStyle==='none' && s.boxShadow!=='none' && s.borderColor==='rgb(128, 104, 237)'})()`,'original field focus');
        await admin.cmd('Input.insertText',{text:bill.minimum});
        const watcher=await device(await ctx.login(extra[3]),true);
        const register=await device(await ctx.login(ctx.admin),true);
        await go(register,'/deposit');
        await register.wait('document.querySelector(".table-wrap tfoot")','register before payment');
        assert.ok(await register.evaluate('!document.querySelector(".table-wrap tbody").innerText.includes("Synthetic 3")'));
        await go(watcher,'/history');
        await watcher.wait('document.body.innerText.includes("No records found")','empty history');
        await admin.network(true);
        await admin.wait('!navigator.onLine','offline');
        await click(admin,'form button');
        await admin.wait('document.body.innerText.includes("pending confirmation")','outbox');
        await admin.network(false);
        await admin.wait('document.body.innerText.includes("Already collected") || document.body.innerText.includes("Confirmed")','reconnect');
        await ctx.until(async()=>await Deposit.countDocuments({member:extra[3].id})===1);
        await watcher.wait('document.querySelector(".open-receipt")','live receipt');
        await register.wait('document.querySelector(".table-wrap tbody")?.innerText.includes("Synthetic 3")','live monthly register');
        console.log('PASS scoped register refresh without navigation');
        await capture(watcher,'live-history');
        await go(self,'/');
        await self.wait('document.querySelector(".category.green:not(.member-details) button")','home after history');
        await click(self,'.category.green:not(.member-details) button');
        await self.wait('document.querySelector(\'a[href$="?report=finance"]\')','financial details');
        await click(self,'a[href$="?report=finance"]');
        const year=Math.floor(p/12);
        const {report}=(await api(b,'summary?year='+year+'&month='+(p%12+1))).dashboard;
        const months=report.activity.flatMap((v,i)=>v.posted?[i+1]:[]);
        assert.ok(months.length && months.length<12);
        await self.wait('document.querySelector("tbody a")','annual report');
        assert.deepEqual(await self.evaluate('[...document.querySelectorAll("tbody a")].map(a=>Number(new URL(a.href).searchParams.get("month")))'),months);
        await click(self,'tbody a');
        // V2.0 explicitly permits the entire same-committee financial table.
        await self.wait('document.querySelectorAll("tbody tr").length===5 && document.querySelectorAll("tbody td").length===70 && document.querySelector("thead tr:last-child th:last-child").textContent.endsWith("Expense Share")','committee member detail');
        assert.equal(report.members.length,1,'personal query remains private');
        await capture(self,'shared-report');
        console.log('PASS offline form, reconnect and receipt confirmation');
    }});
}
