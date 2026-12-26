import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import axios from 'axios';
import { QueryClient } from '@tanstack/react-query';
import { bindMessages } from '../src/utils/messageCache.js';
import { createOutbox, guardedPost } from '../src/utils/messageOutbox.js';

const userId = 'a'.repeat(24), committeeId = 'b'.repeat(24);
const id = '12345678-1234-4abc-9123-123456789abc';
const tick = () => new Promise(resolve => setImmediate(resolve));
const row = { userId, committeeId, body: 'hello', clientMessageId: id,
    createdAt: '2026-01-01T00:00:00.000Z', state: 'pending' };
const confirmation = { body: row.body, clientMessageId: id, committee: committeeId,
    sender: { _id: userId, name: 'Test', role: 'Member' }, type: 'group',
    _id: '1'.repeat(24), createdAt: row.createdAt };

function setup(saved = [], options = {}) {
    const posts = [];
    const store = {
        list: async ([u, c]) => saved.filter(r => r.userId === u && r.committeeId === c),
        add: async record => {
            if (saved.some(r => r.clientMessageId === record.clientMessageId)) throw Error('duplicate');
            saved.push(record);
        },
        remove: async record => saved.splice(saved.indexOf(record), 1)
    };
    const box = createOutbox({ userId, committeeId, store, uuid: () => id, current: () => true,
        send: async payload => { posts.push(payload); throw Error('timeout'); }, ...options });
    return { box, posts, saved, store };
}

test('OB01 commit before POST, exact fields, busy guard and duplicate primary key', async () => {
    const { box, saved, store, posts } = setup();
    const gate = Promise.withResolvers();
    const add = store.add;
    store.add = async record => { await gate.promise; await add(record); };
    const first = box.submit('hello');
    assert.equal(await box.submit('hello'), false);
    await tick();
    assert.equal(posts.length, 0);
    gate.resolve();
    assert.equal(await first, true);
    await tick();
    assert.deepEqual(saved, [{ ...row, createdAt: saved[0].createdAt }]);
    assert.deepEqual(posts, [{ body: 'hello', clientMessageId: id }]);
    assert.equal(await box.submit('different'), false);
    assert.equal(saved.length, 1);
    assert.equal(posts.length, 1);
});

test('OB02 ambiguous failure survives reload with same ID and no replay', async () => {
    const t = setup();
    await t.box.submit('hello');
    await tick();
    assert.equal(t.box.snapshot().rows[0].clientMessageId, id);
    const next = setup(t.saved);
    await next.box.restored;
    assert.deepEqual(next.box.snapshot().rows, t.saved);
    assert.deepEqual(next.posts, []);
});

test('OB03 restore filters account, committee, corrupt rows and extra fields', async () => {
    const bad = [null, row, { ...row, state: 'sent' }, { ...row, userId: 'x' },
        { ...row, committeeId: 'x' }, { ...row, extra: 1 }, { ...row, body: ' ' }];
    const t = setup([], { store: { list: async () => bad } });
    await t.box.restored;
    assert.deepEqual(t.box.snapshot().rows, [row]);
    assert.ok(t.box.snapshot().warning);
    for (const patch of [{ userId: 'c'.repeat(24) }, { committeeId: 'd'.repeat(24) }]) {
        const next = setup([row], patch);
        await next.box.restored;
        assert.deepEqual(next.box.snapshot().rows, []);
    }
});

test('OB03 logout during commit retains private row and prevents stale POST', async () => {
    let active = true;
    const t = setup([], { current: () => active });
    const gate = Promise.withResolvers();
    t.store.add = async record => { await gate.promise; t.saved.push(record); };
    const sending = t.box.submit('hello');
    await tick();
    active = false;
    t.box.dispose();
    gate.resolve();
    assert.equal(await sending, false);
    assert.deepEqual(t.box.snapshot().rows, []);
    assert.equal(t.saved.length, 1);
    assert.equal(t.posts.length, 0);
});

test('OB03 Axios guard rejects changed credentials or disposed feed before adapter', async () => {
    let calls = 0, active = true, account = 'first';
    const api = axios.create({ adapter: async config => {
        calls++;
        return { data: config.data, status: 200, headers: {}, config };
    } });
    api.interceptors.request.use(config => {
        config.headers.Authorization = 'Bearer ' + account;
        return config;
    });
    const send = () => guardedPost(api, 'first')('/messages', { body: 'hello' },
        { messageCurrent: () => active });
    await send();
    const stale = send();
    account = 'second';
    await assert.rejects(stale, /authorization changed/);
    account = 'first';
    active = false;
    await assert.rejects(send(), /authorization changed/);
    assert.equal(calls, 1);
});

function feedSetup(saved = []) {
    const socket = Object.assign(new EventEmitter(), { connected: true });
    const client = new QueryClient();
    const { store } = setup(saved);
    const response = Promise.withResolvers();
    const api = { post: () => response.promise, get: async () => ({ data: { messages: [confirmation] } }) };
    let feed;
    const info = { userId, committeeId, role: 'Member' };
    const stop = bindMessages({ user: { id: userId, role: 'Member' }, sessionId: 's', socket,
        client, api, authorized: () => true, publish: value => { feed = value; },
        makeOutbox: options => createOutbox({ ...options, store, uuid: () => id }) });
    assert.equal(feed, undefined);
    socket.emit('socket:ready', info);
    return { socket, saved, response, stop, client, info, get feed() { return feed; } };
}

test('OB02/03 disconnect preserves pending, scope change clears it and revoke disposes', async () => {
    const t = feedSetup([row]);
    const old = t.feed.outbox;
    await old.restored;
    t.socket.emit('disconnect');
    assert.deepEqual(old.snapshot().rows, [row]);
    t.socket.emit('socket:ready', { ...t.info, committeeId: 'c'.repeat(24) });
    await t.feed.outbox.restored;
    assert.deepEqual(old.snapshot().rows, []);
    assert.deepEqual(t.feed.outbox.snapshot().rows, []);
    t.socket.emit('session:revoked');
    assert.equal(t.feed, null);
    assert.deepEqual(t.saved, [row]);
    t.stop();
});

test('OB04 socket first and API first both reconcile exactly once', async () => {
    for (const first of ['socket', 'api']) {
        const t = feedSetup();
        await t.feed.outbox.submit('hello');
        const event = () => t.socket.emit('message:new', confirmation);
        const post = () => t.response.resolve({ data: { message: confirmation } });
        if (first === 'socket') event(); else post();
        await tick();
        assert.equal(t.saved.length, 0);
        if (first === 'socket') post(); else event();
        await tick();
        assert.equal(t.client.getQueryData(t.feed.key).messages.length, 1);
        assert.deepEqual(t.feed.outbox.snapshot().rows, []);
        t.stop();
    }
});

test('OB04 restored row reconciles against history without removing another ID', async () => {
    const other = { ...row, clientMessageId: id.replace('1', '2') };
    const t = feedSetup([row, other]);
    await t.feed.load();
    await tick();
    assert.deepEqual(t.saved, [other]);
    t.stop();
});

test('OB04 wrong scope, sender, body or ID cannot purge pending', async () => {
    const t = setup([row]);
    for (const patch of [{ committee: 'other' }, { sender: { _id: 'other' } },
        { body: 'different' }, { clientMessageId: 'other' }]) {
        await t.box.reconcile([{ ...confirmation, ...patch }]);
        assert.deepEqual(t.saved, [row]);
    }
});

test('OB05 unavailable storage, quota and cleanup failures stay visible', async () => {
    const fail = async () => { throw Error('quota'); };
    const t = setup([], { store: { list: fail, add: fail } });
    await t.box.restored;
    assert.ok(t.box.snapshot().warning);
    assert.equal(await t.box.submit('hello'), false);
    assert.ok(t.box.snapshot().error);
    assert.equal(t.posts.length, 0);
    const next = setup([row]);
    next.store.remove = fail;
    await next.box.reconcile([confirmation]);
    assert.ok(next.box.snapshot().warning);
    assert.deepEqual(next.saved, [row]);
});

// Exercise the native adapter boundary with request/transaction events, without a browser.
test('OB01/05 IndexedDB waits for commit, handles abort, scoped lookup and exact deletion', async t => {
    const {credentials,unseal}=await import('../src/universal-auth/vault.js');
    credentials({storageKey:btoa('x'.repeat(32))});
    t.after(()=>credentials(null));
    async function until(check){
        for(let i=0;i<100&&!check();i++)await new Promise(r=>setTimeout(r,2));
        assert.ok(check());
    }
    const original = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
    t.after(() => {
        if (original) Object.defineProperty(globalThis, 'indexedDB', original);
        else Reflect.deleteProperty(globalThis, 'indexedDB');
    });
    const calls = [];
    let saved, tx, upgrade = true;
    const table = {
        createIndex(name, fields) { calls.push([name, fields]); },
        index(name) {
            return { getAll(scope) {
                calls.push([name, scope]);
                const request = { result: saved ? [saved] : [] };
                queueMicrotask(()=>request.onsuccess());
                return request;
            } };
        },
        add(record) { saved = structuredClone(record); return {}; },
        put(record) { saved = structuredClone(record); return {}; },
        count(){const r={};setImmediate(()=>r.onsuccess());return r},
        get(key) {
            calls.push(key);
            const request = { result: saved };
            queueMicrotask(() => request.onsuccess());
            return request;
        },
        delete(key) { calls.push(key); saved = undefined; }
    };
    const db = {
        createObjectStore(name, options) { calls.push([name, options.keyPath]); return table; },
        transaction(name, mode) {
            tx = { objectStore: () => table, abort() { this.onabort(); } };
            table.transaction = tx;
            calls.push(mode);
            return tx;
        },
        close() {}
    };
    Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: {
        open() {
            const request = { result: db };
            queueMicrotask(() => {
                if (upgrade) request.onupgradeneeded();
                upgrade = false;
                request.onsuccess();
            });
            return request;
        }
    } });
    const posts = [];
    const box = createOutbox({ userId, committeeId, current: () => true, uuid: () => id,
        send: async payload => posts.push(payload) });
    await until(()=>calls.length>=4);
    await tick();
    await new Promise(r=>setTimeout(r,20));
    tx.oncomplete();
    await box.restored;
    assert.deepEqual(calls, [
        ['pending', ['userId', 'committeeId', 'clientMessageId']],
        ['scope', ['userId', 'committeeId']],
        'readwrite', ['scope', [userId, committeeId]]
    ]);
    const aborted = box.submit('hello');
    await until(()=>saved);
    tx.abort();
    saved = undefined;
    assert.equal(await aborted, false);
    assert.equal(posts.length, 0);
    const committed = box.submit('hello');
    await until(()=>saved);
    assert.equal(posts.length, 0);
    tx.oncomplete();
    assert.equal(await committed, true);
    assert.equal(posts.length, 1);
    const reloaded = createOutbox({ userId, committeeId, current: () => true });
    const previousTx=tx;
    await until(()=>tx!==previousTx);
    await new Promise(r=>setTimeout(r,50));
    tx.oncomplete();
    await reloaded.restored;
    assert.equal(saved.vault,1);
    assert.equal(saved.body,undefined);
    assert.deepEqual(reloaded.snapshot().rows, [await unseal(saved,JSON.stringify([userId,committeeId,id]))]);
    const removing = reloaded.reconcile([confirmation]);
    await until(()=>!saved);
    tx.oncomplete();
    await removing;
    assert.equal(saved, undefined);
    assert.deepEqual(calls.filter(v=>Array.isArray(v)&&v.length===3&&v[0]===userId), [[userId, committeeId, id], [userId, committeeId, id]]);
});
