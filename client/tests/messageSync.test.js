import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { QueryClient } from '@tanstack/react-query';
import { bindMessages } from '../src/utils/messageCache.js';
import { receiptStatus, createReceipts } from '../src/utils/messageReceipts.js';
import { createOutbox } from '../src/utils/messageOutbox.js';
import { recoverySignals } from '../src/utils/messageSync.js';

const userId = 'a'.repeat(24), committeeId = 'b'.repeat(24), other = 'c'.repeat(24);
const scope = { userId, committeeId };
const ready = { ...scope, role: 'Member' };
const id = n => String(n).padStart(24, '0');
const createdAt = '2026-12-18T00:00:00.000Z';
const row = (n, sender = other) => ({
    _id: id(n), sender: { _id: sender, name: 'Test', role: 'Member' },
    committee: committeeId, type: 'group', createdAt, updatedAt: createdAt, body: 'item ' + n
});
const page = (cursor, messages = [], more = false, extra = {}) => ({
    ...scope, cursor, messages, more, statuses: [], unreadMessages: 5,
    incomplete: false, fallback: false, ...extra
});
const tick = () => new Promise(resolve => setImmediate(resolve));

function harness(t, options = {}) {
    const client = new QueryClient();
    const socket = Object.assign(new EventEmitter(), { connected: true });
    const calls = [], acked = [], reconciled = [];
    let feed, reads = 0, count = 0, authorized = true;
    const api = {
        get: async () => {
            reads++;
            return { data: { ...scope, cursor: 'initial', messages: options.history || [], ...options.initial } };
        },
        sync: async (path, body, guard) => {
            assert.equal(path, '/messages/sync');
            assert.equal(body.committeeId, committeeId);
            calls.push({ body, guard });
            return { data: await options.reply(body, calls.length) };
        },
        post: options.post
    };
    const stop = bindMessages({
        api, client, socket, user: { id: userId, role: 'Member', committee: committeeId },
        initial: ready, sessionId: 'session', authorized: () => authorized, publish: f => { feed = f; },
        makeOutbox: options.makeOutbox || (() => ({
            reconcile: messages => reconciled.push(...messages), dispose() {}
        })),
        makeReceipts: options.makeReceipts || (() => ({
            received: messages => acked.push(...messages), ready() {}, disconnect() {}, dispose() {},
            revision: () => 0, recovered: value => { count = value; }
        }))
    });
    t.after(stop);
    const key = feed.key;
    return {
        client, socket, calls, acked, reconciled, key, feed,
        get count() { return count; }, get reads() { return reads; },
        state: () => client.getQueryData(key),
        loseAuth() { authorized = false; },
        reconnect() {
            socket.emit('disconnect');
            socket.emit('socket:ready', ready);
            return feed.retrySync();
        }
    };
}

test('SY04 gap of 707 tied messages, duplicate ready and live overlap preserve every acknowledgement', async t => {
    const rows = Array.from({ length: 707 }, (_, n) => row(n + 1));
    const gate = Promise.withResolvers();
    const h = harness(t, { reply: async ({ cursor }, n) => {
        assert.equal(cursor, n === 1 ? 'initial' : 'p' + (n - 1));
        if (n === 1) await gate.promise;
        return page('p' + n, rows.slice((n - 1) * 100, n * 100), n < 8);
    } });
    await h.feed.load();
    const recovering = h.reconnect();
    h.socket.emit('socket:ready', ready);
    assert.equal(h.feed.retrySync(), recovering);
    await tick();
    assert.equal(h.calls.length, 1);
    h.socket.emit('message:new', row(708));
    h.socket.emit('message:new', { ...row(706), body: 'newer', updatedAt: '2026-12-18T01:00:00.000Z' });
    gate.resolve();
    await recovering;
    assert.equal(h.calls.length, 8);
    assert.equal(h.reads, 1);
    assert.equal(new Set(h.acked.map(m => m._id)).size, 708);
    assert.equal(new Set(h.reconciled.map(m => m._id)).size, 708);
    assert.equal(h.state().messages.length, 500);
    assert.equal(h.state().messages.at(-3).body, 'newer');
    assert.equal(h.state().messages.at(-1)._id, id(708));
    assert.equal(h.state().stale, false);
    assert.equal(h.count, 5);
});

test('SY05 invalid, interrupted or wrong-scope pages do not advance checkpoint, manual retry resumes', async t => {
    const h = harness(t, { reply: (_, n) => {
        if (n === 1) return page('one', [row(1)], true);
        if (n === 2) throw Error('offline');
        if (n === 3) return page('bad', [row(2)], false, { committeeId: other });
        if (n === 4) return page('bad', [row(2)], false, { userId: other });
        if (n === 5) return page('bad', [{ ...row(2), body: '' }]);
        if (n === 6) return page('one', [], true);
        return page('done', [row(2)]);
    } });
    await h.feed.load();
    await h.reconnect();
    h.socket.emit('socket:ready', ready);
    await tick();
    assert.equal(h.calls.length, 2);
    for (let i = 0; i < 5; i++) {
        assert.ok(h.state().syncError && h.state().stale);
        assert.equal(h.state().messages.length, 1);
        await h.feed.retrySync();
    }
    assert.ok(h.calls.slice(1).every(c => c.body.cursor === 'one'));
    assert.equal(h.state().messages.length, 2);
    assert.equal(h.state().syncError, false);
});

test('SY05 disconnected request cannot advance, next ready serializes a new pass', async t => {
    const gate = Promise.withResolvers();
    const h = harness(t, { reply: (_, n) => n === 1 ? gate.promise : page('good', [row(2)]) });
    await h.feed.load();
    const first = h.reconnect();
    await tick();
    h.reconnect();
    assert.equal(h.calls.length, 1);
    assert.equal(h.calls[0].guard.messageCurrent(), false);
    gate.resolve(page('bad', [row(1)]));
    await first;
    await tick();
    assert.equal(h.calls[1].body.cursor, 'initial');
    assert.deepEqual(h.state().messages, [row(2)]);
});

test('SY05 logout, token replacement, committee change and cache eviction reject stale data', async t => {
    for (const revoke of [h => h.socket.emit('session:revoked'), h => h.loseAuth(),
        h => h.socket.emit('socket:ready', { ...ready, committeeId: other }), h => h.client.clear()]) {
        const gate = Promise.withResolvers();
        const h = harness(t, { reply: () => gate.promise });
        await h.feed.load();
        const running = h.reconnect();
        await tick();
        revoke(h);
        assert.equal(h.calls[0].guard.messageCurrent(), false);
        gate.resolve(page('late', [row(1)]));
        await running;
        assert.ok(!h.state()?.messages.length);
        assert.equal(h.count, 0);
    }
});

test('SY06 missing cursor triggers explicit snapshot with replay, missing receipt evidence stays visible', async t => {
    const h = harness(t, { initial: { cursor: null }, reply: (_, n) => n === 1
        ? page('tail', [row(2)], true, { fallback: true, incomplete: true })
        : page('done', [row(3)]) });
    await h.feed.load();
    assert.equal(h.reads, 1);
    assert.equal(h.calls.length, 0);
    await h.reconnect();
    assert.deepEqual(h.calls.map(c => c.body.cursor), [null, 'tail']);
    assert.equal(h.state().evidenceMissing, true);
    assert.equal(h.state().messages.length, 2);
});

test('SY06 earlier keyset view after overflow is independent of the recovery cursor', async t => {
    const history = Array.from({ length: 500 }, (_, n) => row(n + 2));
    const h = harness(t, { history, reply: body => body.before
        ? page(null, [row(1)], false, { older: true }) : page('next') });
    await h.feed.load();
    await h.feed.earlier();
    assert.deepEqual(h.calls[0].body.before, { id: id(2), createdAt });
    assert.deepEqual(h.state().older, [row(1)]);
    h.feed.latest();
    assert.equal(h.state().messages.length, 500);
    await h.reconnect();
    assert.equal(h.calls[1].body.cursor, 'initial');
});

test('SY07 missed old receipt and unread reconciliation cannot regress a concurrent read', async t => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const gate = Promise.withResolvers();
    const statuses = status => [{ messageId: id(1), status }];
    const h = harness(t, { history: [row(1, userId)], makeReceipts: createReceipts,
        post: async () => ({ data: { ...scope, statuses: statuses('Read'), unreadMessages: 0 } }),
        reply: () => gate.promise });
    await h.feed.load();
    const sync = h.reconnect();
    await tick();
    t.mock.timers.tick(50);
    await tick();
    assert.equal(h.feed.receipts.unread(), 0);
    gate.resolve(page('result', [], false, { statuses: statuses('Delivered'), unreadMessages: 9 }));
    await sync;
    assert.equal(receiptStatus(h.state().messages[0]), 'Read');
    assert.equal(h.feed.receipts.unread(), 0);
    t.mock.timers.tick(50);
    await tick();
    assert.equal(h.feed.receipts.unread(), 0);
});

test('SY07 recovery patches old sender status without new message and reconciles original Outbox ID', async t => {
    const clientMessageId = '12345678-1234-4abc-9123-123456789abc';
    const saved = [{ ...scope, clientMessageId, body: 'item 2', createdAt, state: 'pending' }];
    const h = harness(t, { history: [row(1, userId)],
        makeOutbox: opts => createOutbox({ ...opts, store: {
            list: async () => saved, remove: async record => saved.splice(saved.indexOf(record), 1)
        } }),
        reply: () => page('result', [{ ...row(2, userId), clientMessageId }], false, {
            statuses: [{ messageId: id(1), status: 'Delivered' }, { messageId: id(2), status: 'Sent' }]
        }) });
    await h.feed.load();
    await h.reconnect();
    assert.equal(receiptStatus(h.state().messages[0]), 'Delivered');
    assert.equal(saved.length, 0);
    assert.equal(h.feed.outbox.snapshot().rows.length, 0);
});

test('SY04 foreground and online signal once each, cleanup stops wakes', () => {
    const win = new EventTarget(), doc = new EventTarget();
    let calls = 0;
    doc.visibilityState = 'hidden';
    const stop = recoverySignals(() => calls++, win, doc);
    doc.visibilityState = 'visible';
    doc.dispatchEvent(new Event('visibilitychange'));
    doc.dispatchEvent(new Event('visibilitychange'));
    win.dispatchEvent(new Event('online'));
    stop();
    win.dispatchEvent(new Event('online'));
    assert.equal(calls, 2);
});

test('SY05 repeated snapshot pages with rotated tokens stop before another request', async t => {
    const h = harness(t, { reply: (_, n) => page('new' + n, [row(1)], true, { fallback: true }) });
    await h.feed.load();
    await h.reconnect();
    assert.equal(h.calls.length, 2);
    assert.equal(h.calls[0].body.begin, true);
    assert.equal(h.calls[1].body.begin, false);
    assert.ok(h.state().syncError && h.state().stale);
});

test('SY07 failed local reconciliation keeps the exact prior checkpoint for replay', async t => {
    let reject = true;
    const h = harness(t, {
        makeOutbox: () => ({
            reconcile: items => {
                if (items.length && reject) throw Error('storage');
            }, dispose() {}
        }),
        reply: () => page('after', [row(2)])
    });
    await h.feed.load();
    await h.reconnect();
    assert.ok(h.state().syncError);
    reject = false;
    await h.feed.retrySync();
    assert.deepEqual(h.calls.map(c => c.body.cursor), ['initial', 'initial']);
    assert.equal(h.state().messages.length, 1);
    assert.equal(h.state().syncError, false);
});
test('SY04 global feed without Messages restores a gap and still initializes history exactly once', async t => {
    const gate = Promise.withResolvers();
    const h = harness(t, { history: [row(1)], reply: body =>
        body.anchor ? { ...scope, cursor: 'background' } : gate.promise });
    await tick();
    assert.equal(h.reads, 0);
    assert.equal(h.calls[0].body.anchor, true);
    h.socket.emit('socket:ready', ready);
    await tick();
    assert.equal(h.calls.length, 1);
    const recovery = h.reconnect();
    await tick();
    assert.equal(h.calls[1].body.cursor, 'background');
    const openings = [h.feed.load(), h.feed.load()];
    assert.equal(h.reads, 0);
    gate.resolve(page('restored', [row(2)]));
    await Promise.all([recovery, ...openings]);
    assert.equal(h.reads, 1);
    assert.deepEqual(h.state().messages, [row(1), row(2)]);
    assert.equal(h.state().initialized, true);
    assert.ok(h.acked.some(m => m._id === id(2)));
});