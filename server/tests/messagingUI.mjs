// Invoked by m29Replica with synthetic accounts and a disposable local replica set.
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { Message, MessageReceipt } from '../models/index.js';

export async function checkUI({ admin, mobile, a, b, c, api, group, historyGets, origin, send, until }) {
    const button = label => 'document.querySelector(' + JSON.stringify('[aria-label="' + label + '"]') + ')';
    const click = async (page, label) => {
        await page.wait(button(label) + ' && !' + button(label) + '.disabled', label);
        await page.evaluate(button(label) + '.click()');
    };
    const has = body => 'document.body.innerText.includes(' + JSON.stringify(body) + ')';
    const context = async (page, selector) => {
        await page.evaluate('document.querySelector(' + JSON.stringify(selector) +
            ').dispatchEvent(new MouseEvent("contextmenu",{bubbles:true,cancelable:true}))');
        await page.wait('document.querySelector(".selected")', 'context selection');
    };
    const touch = async (type, point) => mobile.cmd('Input.dispatchTouchEvent',
        { type, touchPoints: point ? [point] : [] });
    for (const page of [admin, mobile]) {
        await page.wait(has('No messages yet'), 'authorized history');
        assert(await page.evaluate('!document.querySelector(".topbar,.drawer,.bottom-nav,.page") && document.querySelector(".chat").offsetHeight===innerHeight'));
    }
    await mobile.evaluate('document.querySelector(".chat-compose input").focus()');
    await mobile.cmd('Emulation.setDeviceMetricsOverride', { width: 360, height: 410, deviceScaleFactor: 2, mobile: true });
    await mobile.wait('Math.abs(document.querySelector(".chat-compose").getBoundingClientRect().bottom-visualViewport.height)<2', 'viewport bottom');
    assert(await mobile.evaluate('document.activeElement.tagName==="INPUT"'));
    await touch('touchStart', { x: 150, y: 120 });
    await touch('touchEnd');
    await mobile.wait('document.activeElement.tagName!=="INPUT" && location.pathname==="/messages"', 'dismiss');
    await mobile.cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    console.log('PASS MUI03/04 full viewport and outside touch dismiss for focused composer');

    const first = (await send(a, 'alpha', 'first')).message;
    await admin.write('beta');
    await mobile.wait(has('beta'), 'second incoming');
    await mobile.write('gamma');
    await admin.wait(has('gamma'), 'third incoming');
    for (const page of [admin, mobile]) {
        await page.wait('document.querySelectorAll(".bubble").length===3', 'three rows');
        assert.deepEqual(await page.evaluate(`Array.from(document.querySelectorAll('.msg-row')).map(r =>
            [!!r.querySelector('.msg-avatar'),!!r.querySelector('.msg-name'),getComputedStyle(r.querySelector('.bubble'),'::before').content!=='none'])`),
            [[true,true,true],[false,false,false],[true,true,true]]);
        const colors = await page.evaluate(`[getComputedStyle(document.querySelector('.mine')).backgroundColor,
            getComputedStyle(document.querySelector('.bubble:not(.mine)')).backgroundColor,
            getComputedStyle(document.querySelector('.bubble p')).color]`);
        assert.deepEqual(colors, ['rgb(214, 248, 201)', 'rgb(255, 255, 255)', 'rgb(0, 0, 0)']);
    }
    console.log('PASS MUI08 mirrored runs, avatars, names, tails and bubble colors');
    const point = await mobile.evaluate('(()=>{const r=document.querySelector(".mine p").getBoundingClientRect();return {x:r.x+4,y:r.y+4}})()');
    await touch('touchStart', point);
    await touch('touchMove', { x: point.x, y: point.y - 30 });
    await delay(650);
    await touch('touchEnd');
    assert(!await mobile.evaluate('!!document.querySelector(".selected")'));
    await touch('touchStart', point);
    await delay(700);
    await touch('touchEnd');
    await mobile.wait('document.querySelector(".selected") && !document.querySelector("dialog")', 'long press selection');
    await mobile.evaluate('document.querySelector(".bubble").click()');
    await mobile.wait('document.querySelectorAll(".selected").length===2', 'two selected');
    for (const label of ['Edit','Delete','Reply','Info']) assert(await mobile.evaluate(button(label) + '.disabled'));
    await click(mobile, 'Cancel selection');
    await mobile.wait(button('Back to Home'), 'selection cancelled');
    console.log('PASS MUI05/06 scroll suppression, long press, mixed selection permissions and Back');
    await context(admin, '.mine');
    await click(admin, 'Info');
    await admin.wait('document.querySelector("dialog[open] strong")?.textContent==="member"', 'receipt snapshot');
    assert.deepEqual(await admin.evaluate('Array.from(document.querySelectorAll("dialog h3")).map(n=>n.textContent)'),
        ['लंबितPending0','भेजा गयाSent0','पहुँचाDelivered0','पढ़ा गयाRead1','विफलFailed0']);
    assert(await admin.evaluate('document.querySelector("dialog").offsetHeight===innerHeight && document.querySelectorAll(".msg-person > div > small").length===2'));
    await click(admin, 'Back to conversation');
    await admin.wait('!document.querySelector("dialog")', 'close info');
    await click(admin, 'Edit');
    await admin.wait('document.querySelector(".chat-compose input").value==="alpha"', 'edit draft');
    await admin.evaluate('document.querySelector(".chat-compose input").select()');
    await admin.write('alpha changed');
    await mobile.wait(has('alpha changed') + ' && ' + has('Edited'), 'live edit');
    console.log('PASS MUI09/10 five exclusive sections, timestamps and sender Info plus live edit');

    const committeeId = group.id;
    const item = { id: first._id, revision: 1 };
    const change = (auth, action, items, expected, scope = committeeId) =>
        api(auth, 'messages/actions', { action, items, body: 'forbidden', committeeId: scope }, expected);
    await change(null, 'edit', [item], 401);
    await change(b, 'edit', [item], 404);
    await change(c, 'delete', [item], 403);
    const beforeForeignHistory = historyGets();
    const foreign = (await api(c, 'messages')).committeeId;
    const testHistoryGets = historyGets() - beforeForeignHistory;
    assert.equal(testHistoryGets, 1, 'Foreign fixture history request');
    await change(c, 'edit', [item], 404, foreign);
    await api(c, 'messages', { body: 'invalid', replyTo: first._id }, 404);
    await change(a, 'edit', [{ ...item, revision: 0 }], 409);
    const incoming = await Message.findOne({ body: 'gamma' });
    await change(a, 'delete', [item, { id: incoming.id, revision: 0 }], 404);
    assert.equal((await Message.findById(item.id)).body, 'alpha changed');
    assert.equal((await send(a, 'alpha', 'first', 200)).message.body, 'alpha changed');
    await send(a, 'alpha changed', 'first', 409);
    console.log('PASS MUI07 protected actions, foreign references, revision conflict, atomic batch and original retry');

    await context(mobile, '.bubble:not(.mine)');
    await click(mobile, 'Reply');
    await mobile.wait('document.querySelector(".msg-draft")', 'reply draft');
    await mobile.network(true);
    await mobile.wait('!navigator.onLine', 'offline');
    await mobile.write('offline reply');
    await mobile.wait('document.querySelector(".mine [aria-label=Pending]")', 'pending reply');
    await mobile.network(false);
    await admin.wait(has('offline reply'), 'replayed reply');
    await admin.wait('document.querySelector("blockquote")?.textContent.includes("alpha changed")', 'server quote');
    const reply = await Message.findOne({ body: 'offline reply' });
    assert.equal(String(reply.replyTo), item.id);
    assert.equal(await Message.countDocuments({ body: 'offline reply' }), 1);
    console.log('PASS MUI07 offline Outbox carries quote through retry');
    await mobile.network(true);
    await mobile.wait('!navigator.onLine', 'second gap');
    await admin.evaluate('document.querySelector(".mine").focus()');
    await admin.cmd('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter' });
    await admin.wait('document.querySelector(".selected")', 'keyboard select');
    await admin.evaluate('document.querySelectorAll(".mine")[1].click()');
    await admin.wait('document.querySelectorAll(".selected").length===2', 'multi delete');
    await admin.evaluate('window.confirm=()=>false');
    await click(admin, 'Delete');
    assert.equal(await Message.countDocuments({ deletedAt: { $ne: null } }), 0);
    await admin.evaluate('window.confirm=()=>true');
    await click(admin, 'Delete');
    await admin.wait('document.querySelectorAll(".removed").length===2', 'two tombstones');
    await mobile.network(false);
    await mobile.wait('document.querySelectorAll(".removed").length===2', 'recovery tombstones');
    await mobile.wait('document.querySelector("blockquote")?.textContent.includes("Message deleted")', 'quote redaction');
    assert.equal(historyGets() - testHistoryGets, 2, 'Application history requests');
    const history = await api(b, 'messages');
    assert(!JSON.stringify(history).includes('submissionDigest'));
    assert.equal(history.messages.find(m => m._id === reply.id).quote.body, 'Message deleted');
    assert.equal((await send(a, 'alpha', 'first', 200)).message.body, 'Message deleted');
    await api(b, 'messages', { body: 'late', replyTo: item.id }, 404);
    assert.equal(await MessageReceipt.countDocuments({ message: item.id }), 1);
    console.log('PASS MUI07 keyboard, delete confirmation, retained receipts and gap recovery without history reload');

    for (const page of [mobile, admin]) {
        await click(page, 'Back to Home');
        await page.wait('location.pathname==="/" && document.querySelector(".bottom-nav") && document.querySelector(".topbar") && !document.documentElement.classList.contains("msg-open")', 'restore Home');
    }
    console.log('PASS MUI03 Admin and Member Home restore application navigation');
}
