import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { QueryClient } from '@tanstack/react-query';
import { bindMessages } from '../src/utils/messageCache.js';
import { createReceipts, observeChat, receiptStatus, patchStatuses, unreadLabel } from '../src/utils/messageReceipts.js';

const userId = 'a'.repeat(24), committeeId = 'b'.repeat(24), other = 'c'.repeat(24);
const scope = { userId, committeeId };
const mine = { committee: committeeId, type: 'group', _id: '1'.repeat(24),
    sender: { _id: userId, name: 'Test', role: 'Member' }, body: 'hi',
    createdAt: '2026-01-01T00:00:00.000Z' };
const incoming = { ...mine, _id: '2'.repeat(24), sender: { ...mine.sender, _id: other } };
const tick = () => new Promise(resolve => setImmediate(resolve));
function setup(t, answer) {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const socket = Object.assign(new EventEmitter(), { connected: true });
    const client = new QueryClient();
    const requests = [];
    let reads = 0, feed;
    const info = { ...scope, role: 'Member' };
    const api = {
        get: async () => {
            reads++;
            return { data: { messages: [mine, incoming] } };
        },
        post: async (url, body, config) => {
            requests.push({ url, body, config });
            return { data: { ...scope, statuses: [], unreadMessages: 1, ...await answer?.(url, body) } };
        }
    };
    const stop = bindMessages({ client, api, user: { id: userId, role: 'Member', committee: committeeId },
        sessionId: 'test', socket, initial: info, makeReceipts: createReceipts,
        authorized: () => true, publish: next => { feed = next; } });
    t.after(stop);
    return { socket, requests, info, get feed() { return feed; }, get reads() { return reads; },
        rows: () => client.getQueryData(feed.key).messages,
        async advance(ms = 40) { t.mock.timers.tick(ms); await tick(); } };
}

test('RC04 monotonic status and reference preservation, raw flags ignored', () => {
    const rows = [{ ...mine, status: 'Read' }, incoming];
    const statuses = [mine, incoming].map(m => ({ messageId: m._id, status: 'Read' }));
    assert.equal(receiptStatus(rows[0]), 'Sent');
    assert.equal(patchStatuses(rows, statuses, userId, other), rows);
    const next = patchStatuses(rows, statuses, userId, committeeId);
    assert.equal(next[1], incoming);
    assert.equal(receiptStatus(next[0]), 'Read');
    for (const status of ['Sent', 'Delivered', 'Read', 'invalid']) {
        assert.equal(patchStatuses(next, [{ messageId: mine._id, status }], userId, committeeId), next);
    }
});

test('RC04 history delivers incoming only, socket updates one own message without history polling', async t => {
    let status = 'Sent';
    const h = setup(t, () => ({ statuses: [{ messageId: mine._id, status }] }));
    await h.feed.load();
    await h.advance();
    assert.deepEqual(h.requests[0].body, { committeeId, read: [], delivered: [incoming._id], summary: [mine._id] });
    const before = h.rows();
    const event = { ...scope, messageIds: [mine._id] };
    h.socket.emit('message:read', { ...event, userId: other });
    h.socket.emit('message:delivered', { ...event, committeeId: other });
    await h.advance();
    assert.equal(h.requests.length, 1);
    status = 'Delivered';
    h.socket.emit('message:delivered', event);
    await h.advance();
    assert.deepEqual(h.requests[1].body.summary, [mine._id]);
    assert.equal(h.rows()[1], before[1]);
    assert.equal(receiptStatus(h.rows()[0]), 'Delivered');
    status = 'Read';
    h.socket.emit('message:read', event);
    await h.advance();
    assert.equal(receiptStatus(h.rows()[0]), 'Read');
    await h.advance(60000);
    assert.equal(h.reads, 1);
    assert.equal(h.requests.length, 3);
});

test('RC05 only focused visible intersecting chat bubbles trigger one view', () => {
    const win = new EventTarget(), doc = new EventTarget();
    const node = { dataset: { receipt: incoming._id } };
    const root = { contains: n => n === node, querySelectorAll: () => [node] };
    let callback, focused = true, overlay = false;
    doc.hasFocus = () => focused;
    doc.querySelector = () => overlay;
    doc.visibilityState = 'visible';
    win.IntersectionObserver = class {
        constructor(cb) { callback = cb; }
        observe() {} unobserve() {} disconnect() {}
    };
    win.MutationObserver = class { observe() {} disconnect() {} };
    const viewed = [];
    const stop = observeChat(root, id => viewed.push(id), doc, win);
    const entry = { target: node, isIntersecting: true, intersectionRect: { width: 2, height: 2 } };
    callback([{ ...entry, isIntersecting: false }]);
    callback([{ ...entry, intersectionRect: { width: 0, height: 0 } }]);
    focused = false;
    callback([entry]);
    focused = true;
    overlay = true;
    callback([entry]);
    overlay = false;
    doc.visibilityState = 'hidden';
    callback([entry]);
    const stale = callback;
    doc.visibilityState = 'visible';
    doc.dispatchEvent(new Event('visibilitychange'));
    stale([entry]);
    assert.deepEqual(viewed, []);
    callback([entry, entry]);
    assert.deepEqual(viewed, [incoming._id]);
    stop();
    callback([entry]);
    assert.equal(viewed.length, 1);
});

test('RC05 global delivery and coalesced reads update badge only after confirmation', async t => {
    const gate = Promise.withResolvers();
    const h = setup(t, (_, body) => body.read.length ? gate.promise : {});
    h.socket.emit('message:new', incoming);
    await h.advance();
    assert.equal(h.reads, 0);
    assert.equal(h.feed.receipts.unread(), 1);
    assert.deepEqual(h.requests[0].body.delivered, [incoming._id]);
    for (const id of [mine._id, other, incoming._id, incoming._id]) h.feed.receipts.viewed(id);
    await h.advance();
    assert.deepEqual(h.requests[1].body.read, [incoming._id]);
    assert.equal(h.feed.receipts.unread(), 1);
    gate.resolve({ unreadMessages: 0 });
    await tick();
    assert.equal(h.feed.receipts.unread(), 0);
});

test('RC05 badge hides unknown and zero counts, caps 100 and above', () => {
    assert.deepEqual([null, -1, 0, 1, 99, 100, 120].map(unreadLabel),
        [null, null, null, '1', '99', '99+', '99+']);
});

test('RC05 other-device invalidation refreshes scoped unread without a history GET', async t => {
    let count = 104;
    const h = setup(t, () => ({ unreadMessages: count }));
    await h.advance();
    assert.equal(h.feed.receipts.unread(), 104);
    count = 0;
    h.socket.emit('message:unread', { ...scope, messageIds: [] });
    await h.advance();
    assert.equal(h.feed.receipts.unread(), 0);
    assert.equal(h.reads, 0);
});

test('RC06 information restricted to own cached rows and matching response scope', async t => {
    let cid = other;
    const h = setup(t, () => ({ committeeId: cid, messageId: mine._id, recipients: [{ userId: other }] }));
    await h.feed.load();
    assert.equal(await h.feed.receipts.info(incoming._id), null);
    assert.equal(h.requests.length, 0);
    assert.equal(await h.feed.receipts.info(mine._id), null);
    cid = committeeId;
    assert.deepEqual(await h.feed.receipts.info(mine._id), [{ userId: other }]);
    assert.equal(h.requests.at(-1).url, '/messages/' + mine._id + '/info');
});

test('RC06 disconnect queues a view, reconnect resumes, revoke rejects stale callbacks', async t => {
    const gate = Promise.withResolvers();
    const h = setup(t, () => gate.promise);
    const receipts = h.feed.receipts;
    h.socket.emit('message:new', incoming);
    h.socket.emit('disconnect');
    receipts.viewed(incoming._id);
    await h.advance();
    assert.equal(h.requests.length, 0);
    h.socket.emit('socket:ready', h.info);
    await h.advance();
    assert.deepEqual(h.requests[0].body.read, [incoming._id]);
    h.socket.emit('session:revoked');
    assert.equal(h.requests[0].config.messageCurrent(), false);
    gate.resolve({ unreadMessages: 10 });
    await tick();
    assert.equal(receipts.unread(), null);
    assert.equal(h.socket.listenerCount('message:read'), 0);
});
