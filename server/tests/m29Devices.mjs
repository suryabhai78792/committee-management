import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import { mkdtempSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { Message, MessageReceipt, User, Committee } from '../models/index.js';

// Only called by m29Replica with its own loopback server and disposable sessions.
export async function browser({ scenario, origin, a, b, b2, c, api, send, until, historyGets, group, member, io, password }) {
    assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
    const clean = [];
    async function device(user, mobile = false) {
        const profile = mkdtempSync(join(tmpdir(), 'm29-device-'));
        return launch(user,mobile,profile);
    }
    async function launch(user,mobile,profile) {
        const file = join(profile, 'DevToolsActivePort');
        const previous=existsSync(file)?readFileSync(file,'utf8'):'';
        const proc = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
            '--headless=new', '--disable-background-networking', '--disable-sync', '--disable-extensions',
            '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0',
            '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
            '--user-data-dir=' + profile, 'about:blank'
        ], { windowsHide: true, stdio: 'ignore' });
        clean.push(() => { if (proc.exitCode === null) proc.kill(); });
        await until(() => existsSync(file) && readFileSync(file, 'utf8')!==previous && readFileSync(file, 'utf8').includes('/devtools/browser/'));
        const [port, path] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
        const ws = new WebSocket('ws://127.0.0.1:' + port + path);
        await once(ws, 'open');
        clean.push(() => ws.close());
        let serial = 0;
        let exceptions=0;
        const pending = new Map();
        let performanceTrace;
        ws.onmessage = event => {
            const data = JSON.parse(event.data);
            if(performanceTrace && data.method==='Tracing.dataCollected'){
                for(const e of data.params.value){
                    if(e.name==='EventDispatch' && e.args?.data?.type==='scroll'){
                        performanceTrace.scrollUs.push(e.dur||0);
                    }else if(['Paint','CompositeLayers','Layerize','DroppedFrame','DrawFrame'].includes(e.name)){
                        performanceTrace[e.name]++;
                    }
                }
            }
            if(data.method==='Tracing.tracingComplete' && performanceTrace)performanceTrace.complete=true;
            if(data.method==='Runtime.exceptionThrown'||(data.method==='Runtime.consoleAPICalled'&&data.params.type==='error'))exceptions++;
            pending.get(data.id)?.(data);
        };
        function call(method, params = {}, sessionId) {
            return new Promise((resolve, reject) => {
                const id = ++serial;
                const timer = setTimeout(() => reject(Error(method + ' timeout')), 12000);
                pending.set(id, data => {
                    clearTimeout(timer);
                    pending.delete(id);
                    if (data.error) reject(Error(method + ' protocol error'));
                    else resolve(data.result);
                });
                ws.send(JSON.stringify({ id, method, params, sessionId }));
            });
        }
        async function tab(first) {
            const { targetId } = await call('Target.createTarget', { url: 'about:blank' });
            const { sessionId } = await call('Target.attachToTarget', { targetId, flatten: true });
            const cmd = (method, params) => call(method, params, sessionId);
            const evaluate = async expression => {
                const result = await cmd('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
                if (result.exceptionDetails) {
                    throw Error('page evaluation: ' + result.exceptionDetails.text);
                }
                return result.result.value;
            };
            const wait = async (expression, label) => {
                // Navigation replaces the execution context between CDP calls.
                try { await until(() => evaluate('Boolean(' + expression + ')').catch(() => false)); }
                catch {
                    if(process.argv.includes('--otp-ui'))throw Error('page condition: '+label);
                    const state = await evaluate('({online:navigator.onLine, chat:!!document.querySelector(".chat"), worker:!!navigator.serviceWorker?.controller, login:location.pathname==="/login",path:location.pathname,welcome:!!document.querySelector(".welcome"),tokenPresent:!!localStorage.getItem("committee_token"),body:document.body.innerText.slice(0,1500)})').catch(() => null);
                    throw Error('page condition: ' + label + ' ' + JSON.stringify(state));
                }
            };
            await cmd('Network.enable');
            await cmd('Page.enable');
            if(process.argv.includes('--scroll-profile')){
                await cmd('Page.addScriptToEvaluateOnNewDocument',{source:`
                    window.commits=0;
                    window.__REACT_DEVTOOLS_GLOBAL_HOOK__={
                        supportsFiber:true,inject:()=>1,onCommitFiberRoot:()=>window.commits++,
                        onCommitFiberUnmount(){},onPostCommitFiberRoot(){}
                    };`});
            }
            async function traceScroll(begin){
                if(begin){
                    performanceTrace={Paint:0,CompositeLayers:0,Layerize:0,DroppedFrame:0,DrawFrame:0,scrollUs:[]};
                    await call('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline.frame',transferMode:'ReportEvents'});
                    return;
                }
                await call('Tracing.end');
                await until(()=>performanceTrace.complete);
                return performanceTrace;
            }
            if(process.argv.includes('--preview'))await cmd('Runtime.enable');
            await cmd('Emulation.setDeviceMetricsOverride', mobile ?
                { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } :
                { width: 1280, height: 850, deviceScaleFactor: 1, mobile: false });
            if (mobile) await cmd('Emulation.setTouchEmulationEnabled', { enabled: true });
            if (first && user) {
                await cmd('Page.navigate', { url: origin + '/manifest.webmanifest' });
                await wait('location.origin === ' + JSON.stringify(origin), 'origin');
                assert.ok(user.fixtureCookie,'isolated login cookie required');
                await cmd('Network.setCookie',{name:'ua_refresh',value:user.fixtureCookie.slice('ua_refresh='.length),
                    url:origin+'/api/auth',path:'/api/auth',httpOnly:true,sameSite:'Strict'});
            }
            await cmd('Page.navigate', { url: origin + (scenario ? '/' : user ? '/messages' : '/login') });
            if(!user&&process.argv.includes('--v22'))await wait('document.querySelector(".login-card input")','guest');
            else if((user&&process.argv.includes('--v22')&&process.argv.includes('--fast')) || process.argv.includes('--membership') || process.argv[4]==='Quota' || (process.argv[4]==='CFD13'&&!process.argv.includes('--ua')&&(user?.pinSet||process.argv.includes('--queue')&&process.argv.includes('--v20')))){
                await wait('document.querySelector(".use-pin, input[name=pin], .resource-capacity, main.page")','authenticated fixture');
                if(await evaluate('!!document.querySelector(".use-pin")')){
                    await evaluate('document.querySelector(".use-pin").click()');
                }
                if(await evaluate('!!document.querySelector("input[name=pin]")')){
                    await evaluate('document.querySelector("input[name=pin]").focus()');
                    await cmd('Input.insertText',{text:'493681'});
                    await evaluate('document.querySelector(".login-card form").requestSubmit()');
                    await wait('!document.querySelector(".login-card")','fixture PIN unlocked');
                }
                await wait('document.querySelector(".resource-capacity, main.page")','fixture home');
                if(process.argv.includes('--installment-lock')&&user.user.role==='Admin')await wait('document.querySelector(".resource-capacity")','quota form');
            }
            else if(process.argv[4]==='Quota'||(process.argv.includes('--installment-lock') && user?.user?.role==='Admin'))await wait('document.querySelector(".resource-capacity")','quota form');
            else if(process.argv.includes('--ua') && process.argv.includes('--browser'))await wait('document.querySelector(".use-pin, .login-card input, .welcome, main.page")','UA initial page');
            else await wait(['CFD','CFD13'].includes(process.argv[4]) ? 'document.querySelector(".welcome, main.page .stack .section-head")' : scenario ? 'document.querySelector(\'select[aria-label=Committee]\')' : user ? 'document.querySelector(".chat-compose input")' : 'document.querySelector(".login-card input")', 'initial page');
            const write = async text => {
                await evaluate('document.querySelector(".chat-compose input").focus()');
                await cmd('Input.insertText', { text });
                await wait('document.querySelector(".chat-compose button:enabled")', 'send enabled');
                await evaluate('document.querySelector(".chat-compose button").click()');
            };
            const network = offline => cmd('Network.emulateNetworkConditions',
                { offline, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
            async function restart(){
                const stopped=once(proc,'exit');
                // Chrome may close the debugging transport before sending the acknowledgement.
                await Promise.race([call('Browser.close'),stopped]);
                await stopped;
                return launch(null,mobile,profile);
            }
            const close=()=>call('Target.closeTarget',{targetId});
            async function crash(){
                const crashed=once(ws,'close');
                proc.kill();
                await crashed;
                return launch(null,mobile,profile);
            }
            return { cmd, evaluate, wait, write, network, restart, close, crash, profile:traceScroll, exceptions:()=>exceptions, another: () => tab(false) };
        }
        return tab(true);
    }
    try {
        if (scenario) return await scenario(device);
        if (['--login-baseline', '--account-ui'].includes(process.argv[4])) {
            const { testLogin } = await import('./accountBrowser.mjs');
            return await testLogin({ device, api, a, b, b2, password, origin, until,
                baseline: process.argv[4] === '--login-baseline' });
        }
        const admin = await device(a);
        const mobile = await device(b, true);
        if (process.argv[4] === '--mui') {
            const { checkUI } = await import('./messagingUI.mjs');
            return await checkUI({ admin, mobile, a, b, c, api, member, group, historyGets, origin, send, until });
        }
        const text = value => 'document.body.innerText.includes(' + JSON.stringify(value) + ')';
        const status = name => 'document.querySelector(\'.mine [aria-label="' + name + '"]\')';
        if (process.argv[4] === '--compatibility') {
            const { compatibility } = await import('./m14Compatibility.mjs');
            return await compatibility({ a, b, b2, c, api, send, until, group, member, io,
                admin, mobile, foreign: await device(c), text });
        }
        if (process.argv[4] === '--responsive') {
            const desktop = await device(b2);
            const tab = await mobile.another();
            await mobile.wait('document.hidden', 'background original');
            await tab.wait(text('No messages yet'), 'new tab loaded');
            await tab.network(true);
            await tab.wait('!navigator.onLine', 'offline active tab');
            await desktop.write('parallel-profile');
            await admin.wait(text('parallel-profile'), 'other session sender');
            assert(!await tab.evaluate(text('parallel-profile')));
            await tab.network(false);
            await tab.wait(text('parallel-profile'), 'offline gap');
            await mobile.cmd('Page.bringToFront');
            await mobile.wait(text('parallel-profile'), 'hidden tab gap');
            await mobile.wait(status('Read'), 'other session read');
            assert.equal(await mobile.evaluate('document.querySelectorAll(".mine").length'), 1);
            console.log('PASS IN05 independent profile send, offline and hidden tabs converge once');
            const long = 'x'.repeat(240);
            await admin.write(long);
            await mobile.wait(text(long), 'incoming long text');
            for (const [width, height] of [[320, 640], [768, 1024], [844, 390]]) {
                await mobile.cmd('Emulation.setDeviceMetricsOverride',
                    { width, height, deviceScaleFactor: 2, mobile: true });
                await mobile.wait('innerWidth === ' + width, 'resize ' + width);
                await mobile.evaluate('document.querySelector(".chat-compose").scrollIntoView({block:"center"})');
                await delay(350);
                const layout = await mobile.evaluate(`(() => {
                    const body = document.querySelector('.chat-body');
                    const rect = document.querySelector('.chat-compose input').getBoundingClientRect();
                    const hit = document.elementFromPoint(rect.x + rect.width/2, rect.y + rect.height/2);
                    return [document.documentElement.scrollWidth <= innerWidth, body.scrollWidth <= body.clientWidth,
                        rect.width > 50, hit?.tagName === 'INPUT', !document.querySelector('.bubble:not(.mine) button')];
                })()`);
                assert.deepEqual(layout, [true,true,true,true,true], 'layout ' + width + ': ' + layout);
            }
            console.log('PASS IN09 320 portrait, tablet, phone landscape, long text and reachable input');
            await mobile.cmd('Emulation.setDeviceMetricsOverride',
                { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
            await mobile.write('gesture');
            await admin.wait(text('gesture'), 'gesture committed');
            await mobile.wait('document.querySelectorAll(".mine [aria-label=Read]").length === 2', 'gesture read');
            await mobile.evaluate('Array.from(document.querySelectorAll(".mine p")).at(-1).scrollIntoView({block:"center"})');
            await delay(350);
            const point = await mobile.evaluate('(()=>{const r=Array.from(document.querySelectorAll(".mine p")).at(-1).getBoundingClientRect();return {x:r.x+4,y:r.y+4}})()');
            const touch = type => mobile.cmd('Input.dispatchTouchEvent',
                { type, touchPoints: type === 'touchStart' ? [point] : [] });
            await touch('touchStart');
            await touch('touchEnd');
            await delay(650);
            assert(!await mobile.evaluate('!!document.querySelector("dialog[open]")'));
            await touch('touchStart');
            await delay(750);
            await touch('touchEnd');
            await mobile.wait('document.querySelector("[aria-label=Info]:enabled")', 'selected');
            await mobile.evaluate('document.querySelector("[aria-label=Info]").click()');
            await mobile.wait('document.querySelector("dialog[open] strong")?.textContent === "admin"', 'recipient identity');
            assert(await mobile.evaluate('document.querySelector("dialog").scrollWidth <= document.querySelector("dialog").clientWidth'));
            await mobile.evaluate('document.querySelector("dialog button").click()');
            console.log('PASS IN09 tap stays closed, long press shows correct recipient without overflow');
            await api(b2, 'auth/sessions/' + b.sessionId, undefined, 200, 'DELETE');
            for (const page of [mobile, tab]) {
                await page.cmd('Page.bringToFront');
                await page.wait('!localStorage.getItem("committee_token") && !document.querySelector(".chat")', 'shared revocation');
            }
            await desktop.write('still-active');
            await admin.wait(text('still-active'), 'surviving session');
            console.log('PASS IN05 remote logout clears both tabs and preserves second profile');
            return;
        }
        await admin.write('admin-live');
        await mobile.wait(text('admin-live'), 'member live');
        await admin.wait(status('Read'), 'read');
        await mobile.write('member-live');
        await admin.wait(text('member-live'), 'admin live');
        await mobile.wait(status('Read'), 'mobile read');
        for (const view of [admin, mobile]) {
            assert(await view.evaluate('document.documentElement.scrollWidth <= innerWidth'));
            if (view === admin) {
                await view.evaluate('document.querySelector(".mine").dispatchEvent(new MouseEvent("contextmenu",{bubbles:true}))');
            } else {
                const point = await view.evaluate('(()=>{const r=document.querySelector(".mine p").getBoundingClientRect();return {x:r.x+5,y:r.y+5}})()');
                await view.cmd('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
                await delay(750);
                await view.cmd('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            }
            await view.wait('document.querySelector("[aria-label=Info]:enabled")', 'selected');
            await view.evaluate('document.querySelector("[aria-label=Info]").click()');
            await view.wait('document.querySelector("dialog[open] strong")', 'info');
            await view.evaluate('document.querySelector("dialog button").click()');
            await view.wait('!document.querySelector("dialog")', 'conversation');
            await view.evaluate('document.querySelector("[aria-label=\'Cancel selection\']").click()');
        }
        console.log('PASS IN01 IN03 IN09 desktop and mobile viewport, bidirectional live, visible reads and info');
        await mobile.evaluate('document.querySelector(".mine").dispatchEvent(new MouseEvent("contextmenu",{bubbles:true}))');
        await mobile.wait('document.querySelector("[aria-label=Info]:enabled")', 'selection');
        await mobile.evaluate('document.querySelector("[aria-label=Info]").click()');
        await mobile.wait('document.querySelector("dialog[open]")', 'info overlay');
        await admin.write('obscured');
        await mobile.wait(text('obscured'), 'incoming under Info');
        await until(async () => (await api(b, 'notifications')).unreadMessages === 1);
        await admin.wait('document.querySelector(".mine:last-of-type [aria-label=Delivered]") || document.querySelector(".mine [aria-label=Delivered]")', 'delivered');
        await mobile.evaluate('document.querySelector("dialog button").click()');
        await until(async () => (await api(b, 'notifications')).unreadMessages === 0);
        await mobile.evaluate('document.querySelector("[aria-label=\'Cancel selection\']").click()');
        console.log('PASS IN03 obscured chat stays unread until visible');
        const tab = await mobile.another();
        await tab.wait(text('obscured'), 'second tab initial history');
        assert.equal(historyGets(), 3);
        await mobile.wait('document.hidden', 'hidden tab');
        const start = historyGets();
        await admin.write('two-tabs');
        await tab.wait(text('two-tabs'), 'second tab');
        await mobile.cmd('Page.bringToFront');
        await mobile.wait(text('two-tabs'), 'foreground catchup');
        await delay(500);
        assert.equal(historyGets(), start);
        console.log('PASS IN04 IN05 IN08 same-profile tabs, hidden/foreground recovery without history GET');
        await mobile.wait('navigator.serviceWorker.controller', 'installed worker');
        await mobile.network(true);
        await mobile.wait('!navigator.onLine', 'offline');
        await mobile.write('offline-row');
        await mobile.wait(status('Pending'), 'durable pending');
        assert.equal(await Message.countDocuments({ body: 'offline-row' }), 0);
        await mobile.cmd('Page.reload');
        await mobile.wait(text('Retry Connection'), 'offline auth feedback');
        await mobile.network(false);
        await mobile.wait(text('offline-row'), 'automatic reconnect after reload');
        await admin.wait(text('offline-row'), 'offline retry delivered');
        const row = await Message.findOne({ body: 'offline-row' });
        assert.equal(await Message.countDocuments({ body: 'offline-row' }), 1);
        assert.equal(await MessageReceipt.countDocuments({ message: row._id }), 1);
        console.log('PASS IN02 offline PWA reload reconnect automatic retry');
        const second = await device(b2);
        await api(b2, 'auth/sessions/' + b.sessionId, undefined, 200, 'DELETE');
        for (const view of [mobile, tab]) {
            await view.cmd('Page.bringToFront');
            await view.wait('!localStorage.getItem("committee_token") && !document.querySelector(".chat")', 'remote logout');
        }
        await second.write('second-session');
        await admin.wait(text('second-session'), 'remaining device');
        const connected = auth => [...io.of('/').sockets.values()].find(s =>
            s.data.ready && s.data.sessionId === auth.sessionId);
        const original = connected(a);
        assert(original);
        original.disconnect(true);
        await until(() => connected(a) && connected(a).id !== original.id);
        await admin.wait(text('second-session'), 'revalidated history');
        await send(b2, 'after-reconnect');
        await admin.wait(text('after-reconnect'), 'server disconnect recovery');
        console.log('PASS IN05 explicit server disconnect reauthorizes and resumes live delivery');
        const next = await Committee.findOne({ _id: { $ne: group._id } });
        const stale = connected(b2);
        assert(stale);
        let staleEvents = 0;
        stale.onAnyOutgoing(name => { if (name === 'message:new') staleEvents++; });
        await User.updateOne({ _id: member._id }, { committee: next._id });
        await api(b2, 'messages', { body: 'stale send', committeeId: group.id, clientMessageId: 'old' }, 403);
        assert.equal(await Message.countDocuments({ clientMessageId: 'old' }), 0);
        await send(a, 'previous-committee');
        try{
            await until(() => connected(b2)?.data.committeeId === next.id);
        }catch(error){
            console.log('switch state',Boolean(connected(b2)),stale.connected,await second.evaluate(`({
                visible:!document.hidden,chat:!!document.querySelector('.chat'),
                picker:!!document.querySelector('select[aria-label=Committee]'),
                alert:!!document.querySelector('[role=alert]'),login:!!document.querySelector('.login-card'),
                paths:performance.getEntriesByType('resource').slice(-8).map(x=>new URL(x.name).pathname.split('/')[2])
            })`));
            throw error;
        }
        assert.equal(staleEvents, 0);
        await second.wait(text('No messages yet') + ' && !document.querySelector(".bubble")', 'new committee empty');
        // Three initial tabs, offline reload, second device, forced reconnect and changed committee.
        assert.equal(historyGets(), 7);
        console.log('PASS IN06 stale connected session receives no previous committee event or queued send');
        const idle = historyGets();
        await delay(60000);
        assert.equal(historyGets(), idle);
        assert(connected(a) && connected(b2));
        console.log('PASS IN08 60s stable real browser idle, zero extra history GET');
        await second.evaluate('document.querySelector("[aria-label=\'Back to Home\']").click()');
        await second.wait('document.querySelector("[aria-label=Profile]")', 'Home');
        await second.evaluate('document.querySelector("[aria-label=Profile]").click()');
        await second.wait('document.querySelector(".logout")', 'logout button');
        await second.evaluate('document.querySelector(".logout").click()');
        await second.wait('!localStorage.getItem("committee_session_id")', 'logout');
        await api(b2, 'messages', undefined, 401);
        console.log('PASS IN05 remote logout across tabs, separate profile remains authorized, local logout');
    } finally { clean.reverse().forEach(close => close()); }
}
