import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { QueryClient } from '@tanstack/react-query';
import { bindMessages } from '../src/utils/messageCache.js';
import { createOutbox, storage } from '../src/utils/messageOutbox.js';
import { createRetry, outcome } from '../src/utils/messageRetry.js';

const tick = () => new Promise(resolve => setImmediate(resolve));
const userId = 'a'.repeat(24), committeeId = 'b'.repeat(24);
const info = { userId, committeeId, role: 'Member' };
const id = '12345678-1234-4abc-9123-123456789abc';
const row = { userId, committeeId, body: 'original', clientMessageId: id,
    createdAt: '2026-01-01T00:00:00.000Z', state: 'pending' };
const response = payload => ({ data: { message: { ...payload, sender: {
    _id: userId, name: 'Test', role: 'Member' }, type: 'group', committee: committeeId,
    _id: payload.clientMessageId === id ? '1'.repeat(24) : '2'.repeat(24), createdAt: row.createdAt } } });
const http = (status, after) => ({ response: { status, headers: { 'retry-after': after } } });

function memory(rows = [row]) {
    const saved = new Map(rows.map(r => [r.clientMessageId, structuredClone(r)]));
    return {
        saved, list: async () => [...saved.values()],
        add: async r => saved.set(r.clientMessageId, r),
        remove: async r => saved.delete(r.clientMessageId),
        change: async (scope, work) => {
            assert.deepEqual(scope, [userId, committeeId]);
            return work([...saved.values()], r => saved.set(r.clientMessageId, r));
        }
    };
}

function harness({ store = memory(), post = response, locks = null, initial = info } = {}) {
    let now = 1000, feed, valid = true;
    const timers = new Map();
    const clock = { Date: { now: () => now },
        setTimeout(fn, ms) { timers.set(fn, now + ms); return fn; },
        clearTimeout(fn) { timers.delete(fn); } };
    const events = new EventTarget();
    const socket = Object.assign(new EventEmitter(), { connected: true });
    const client = new QueryClient();
    const calls = [];
    const stop = bindMessages({ client, socket, user: { id: userId, role: info.role, committee: committeeId },
        sessionId: 'session', initial, authorized: () => valid, publish: value => { feed = value; },
        api: { post(url, payload, config) {
            calls.push({ url, payload, config });
            return post(payload);
        } },
        makeOutbox: opts => createOutbox({ ...opts, store, uuid: () => id.replace('1', '2'),
            coordinator: args => createRetry({ ...args, clock, locks, events }) })
    });
    return { calls, store, socket, client, timers, events, stop, get feed() { return feed; },
        revoke() { valid = false; },
        ready() { socket.emit('socket:ready', info); },
        async advance(ms) {
            now += ms;
            for (const [fn, deadline] of [...timers]) if (deadline <= now) {
                timers.delete(fn);
                await fn();
            }
            await tick();
        }
    };
}

test('RT01 authenticated reload without page sends original ID and removes confirmed row', async () => {
    const t = harness();
    await tick();
    assert.deepEqual(t.calls.map(c => c.payload), [{ body: row.body, clientMessageId: id }]);
    assert.equal(t.calls[0].url, '/messages');
    assert.equal(t.store.saved.size, 0);
    assert.equal(t.client.getQueryData(t.feed.key).messages.length, 1);
    assert.equal(t.timers.size, 0);
    t.stop();
});

test('RT01 offline enqueue waits for ready and repeated readiness is coalesced', async () => {
    const t = harness({ store: memory([]) });
    t.socket.emit('disconnect');
    await t.feed.outbox.submit('queued');
    t.events.dispatchEvent(new Event('online'));
    await tick();
    assert.equal(t.calls.length, 0);
    t.ready();
    t.ready();
    t.events.dispatchEvent(new Event('pageshow'));
    await tick();
    assert.equal(t.calls.length, 1);
    assert.equal(t.calls[0].payload.body, 'queued');
    assert.equal(t.store.saved.size, 0);
    t.stop();
});

test('RT02 manual submission and repeated wakes cannot overlap an active POST', async () => {
    const gate = Promise.withResolvers();
    const t = harness({ post: payload => payload.clientMessageId === id ? gate.promise : response(payload) });
    await tick();
    const add = t.feed.outbox.submit('second');
    assert.equal(await t.feed.outbox.submit('second'), false);
    await add;
    t.ready();
    t.events.dispatchEvent(new Event('focus'));
    assert.equal(t.calls.length, 1);
    gate.resolve(response(t.calls[0].payload));
    await tick();
    assert.deepEqual(t.calls.map(c => c.payload.body), ['original', 'second']);
    assert.equal(t.store.saved.size, 0);
    t.stop();
});

test('RT02 two tabs share atomic lease with and without Web Locks', async () => {
    let chain = Promise.resolve();
    const lock = { request(name, fn) {
        assert.equal(name, 'committee-outbox:' + userId + ':' + committeeId);
        chain = chain.then(fn);
        return chain;
    } };
    for (const locks of [null, lock]) {
        const gate = Promise.withResolvers();
        const store = memory();
        const a = harness({ store, locks, post: () => gate.promise });
        await tick();
        const b = harness({ store, locks });
        await tick();
        assert.equal(a.calls.length, 1);
        assert.equal(b.calls.length, 0);
        gate.resolve(response(a.calls[0].payload));
        await tick();
        await b.advance(45000);
        assert.equal(b.calls.length, 0);
        assert.equal(store.saved.size, 0);
        a.stop();
        b.stop();
    }
});

test('RT03 account or session change during asynchronous claim prevents dispatch', async () => {
    for (const revoke of [t => t.revoke(), t => t.socket.emit('session:revoked'), t => t.stop()]) {
        const gate = Promise.withResolvers();
        const store = memory();
        const original = store.change;
        store.change = async (...args) => {
            const claimed = await original(...args);
            await gate.promise;
            return claimed;
        };
        const t = harness({ store });
        await tick();
        revoke(t);
        gate.resolve();
        await tick();
        assert.equal(t.calls.length, 0);
        assert.equal(store.saved.size, 1);
        assert.equal(t.timers.size, 0);
        t.stop();
    }
});

test('RT03 unauthorized committee, mixed storage scopes and malformed metadata are excluded', async () => {
    const other = 'd'.repeat(24);
    const t = harness({ initial: { ...info, committeeId: other }, store: memory([
        { ...row, committeeId: other }, { ...row, clientMessageId: id.replace('1', '3'), userId: other },
        { ...row, clientMessageId: id.replace('1', '4'), retry: { kind: 'wait' } }
    ]) });
    assert.equal(t.feed, null);
    t.ready();
    await tick();
    assert.equal(t.calls.length, 0);
    assert.equal(t.store.saved.size, 3);
    assert.ok(t.feed.outbox.snapshot().warning);
    t.stop();
});

test('RT03 401 and 403 invalidate feed and stop callbacks', async () => {
    for (const status of [401, 403]) {
        const t = harness({ post: () => { throw http(status); } });
        await tick();
        assert.equal(t.feed, null);
        assert.equal(t.calls[0].config.messageCurrent(), false);
        assert.equal(t.timers.size, 0);
        assert.equal(t.store.saved.size, 1);
        t.stop();
    }
});

test('RT04 exponential retries respect disconnect and resume with the original ID', async () => {
    let count = 0;
    const t = harness({ post(payload) {
        if (++count === 1) throw Error('ambiguous');
        if (count === 2) throw http(503);
        return response(payload);
    } });
    await tick();
    await t.advance(999);
    assert.equal(t.calls.length, 1);
    await t.advance(1);
    assert.equal(t.calls.length, 2);
    t.socket.emit('disconnect');
    assert.equal(t.timers.size, 0);
    await t.advance(2000);
    assert.equal(t.calls.length, 2);
    t.ready();
    await tick();
    assert.equal(t.calls.length, 3);
    assert.ok(t.calls.every(c => c.payload.clientMessageId === id && c.payload.body === row.body));
    assert.equal(t.store.saved.size, 0);
    assert.equal(outcome(http(500), 6, 0).at, 60000);
    t.stop();
});

test('RT04 Retry-After survives reload, limits manual work and disposal cancels wake', async () => {
    const t = harness({ post: () => { throw http(429, '120'); } });
    await tick();
    await t.feed.outbox.submit('later');
    await tick();
    assert.equal(t.calls.length, 1);
    t.stop();
    assert.equal(t.timers.size, 0);
    const b = harness({ store: t.store });
    await tick();
    await b.advance(119999);
    assert.equal(b.calls.length, 0);
    await b.advance(1);
    assert.equal(b.calls.length, 2);
    assert.equal(outcome(http(503, new Date(90000).toUTCString()), 0, 0).at, 90000);
    b.stop();
});

test('RT04 permanent rejection survives reload and does not block unrelated rows', async () => {
    for (const status of [400, 409, 422]) {
        const t = harness({ post: () => { throw http(status); } });
        await tick();
        assert.equal(t.store.saved.get(id).retry.kind, 'stop');
        assert.equal(t.timers.size, 0);
        t.stop();
        const b = harness({ store: t.store });
        await b.feed.outbox.submit('valid');
        await tick();
        assert.deepEqual(b.calls.map(c => c.payload.body), ['valid']);
        assert.ok(b.store.saved.has(id));
        b.stop();
    }
});

test('RT05 storage claim failure keeps data and schedules bounded recovery', async () => {
    const store = memory();
    const original = store.change;
    store.change = async () => { throw Error('unavailable'); };
    const t = harness({ store });
    await tick();
    assert.equal(t.calls.length, 0);
    assert.equal(store.saved.size, 1);
    assert.ok(t.feed.outbox.snapshot().warning);
    assert.equal(t.timers.size, 1);
    store.change = original;
    await t.advance(60000);
    assert.equal(store.saved.size, 0);
    t.stop();
});

test('RT05 stale lease recovers, late socket confirmation cancels further sends', async () => {
    const store = memory([{ ...row, retry: { kind: 'lease', at: 46000, attempt: 0 } }]);
    const t = harness({ store, post: () => { throw Error('timeout'); } });
    await tick();
    assert.equal(t.calls.length, 0);
    await t.advance(45000);
    assert.equal(t.calls.length, 1);
    t.socket.emit('message:new', response(t.calls[0].payload).data.message);
    await tick();
    await t.advance(1000);
    assert.equal(t.calls.length, 1);
    assert.equal(store.saved.size, 0);
    t.stop();
});

test('RT05 failed confirmation cleanup retries storage without another POST', async () => {
    const store = memory();
    const remove = store.remove;
    store.remove = async () => { throw Error('cleanup failed'); };
    const t = harness({ store });
    await tick();
    assert.equal(t.calls.length, 1);
    assert.equal(store.saved.size, 1);
    assert.deepEqual(t.feed.outbox.snapshot().rows, []);
    store.remove = remove;
    await t.advance(60000);
    assert.equal(store.saved.size, 0);
    assert.equal(t.calls.length, 1);
    t.stop();
});

test('RT05 native adapter uses one readwrite transaction and resolves after commit', async t => {
    const {credentials,unseal}=await import('../src/universal-auth/vault.js');
    credentials({storageKey:btoa('x'.repeat(32))});
    t.after(()=>credentials(null));
    const original = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
    t.after(() => {
        if (original) Object.defineProperty(globalThis, 'indexedDB', original);
        else Reflect.deleteProperty(globalThis, 'indexedDB');
    });
    const calls = [];
    const request = { result: [row] };
    const table = {
        index(name) {
            calls.push(name);
            return { getAll(key) { calls.push(key); return request; } };
        },
        count(){const r={};setImmediate(()=>r.onsuccess());return r},
        put(value) { calls.push(value); }
    };
    const tx = { objectStore: () => table };
    const db = { transaction(name, mode) { calls.push([name, mode]); return tx; }, close() {} };
    Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: {
        open() {
            const result = { result: db };
            queueMicrotask(() => result.onsuccess());
            return result;
        }
    } });
    let committed = false;
    const changing = storage.change([userId, committeeId], (rows, put) => {
        put(rows[0]);
        return 'ok';
    }).then(value => { committed = true; return value; });
    await tick();
    request.onsuccess();
    await tick();
    assert.equal(committed, false);
    for(let i=0;i<100&&!calls[3];i++)await new Promise(r=>setTimeout(r,2));
    const encrypted=calls.pop();
    assert.equal(encrypted.vault,1);
    assert.deepEqual(await unseal(encrypted,JSON.stringify([userId,committeeId,row.clientMessageId])),row);
    assert.deepEqual(calls, [['pending', 'readwrite'], 'scope', [userId, committeeId]]);
    tx.oncomplete();
    assert.equal(await changing, 'ok');
});
