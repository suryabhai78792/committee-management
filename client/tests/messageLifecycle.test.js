import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { QueryClient } from '@tanstack/react-query';
import { bindMessages } from '../src/utils/messageCache.js';

const user = { id: 'a'.repeat(24), role: 'Member', committee: 'b'.repeat(24) };
const info = { userId: user.id, role: user.role, committeeId: user.committee };
const row = (n = 1) => ({
    _id: String(n).padStart(24, '0'), committee: user.committee, type: 'group',
    sender: { _id: user.id, name: 'Test', role: user.role }, body: 'hello',
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
});
const tick = () => new Promise(resolve => setImmediate(resolve));
function setup() {
    const client = new QueryClient();
    const socket = Object.assign(new EventEmitter(), { connected: true });
    const reads = [];
    const api = { get: path => {
        assert.equal(path, '/messages');
        const request = Promise.withResolvers();
        reads.push(request);
        return request.promise;
    }};
    let feed;
    const options = { socket, client, api, user, sessionId: 'test-session',
        authorized: () => true, publish: value => { feed = value; } };
    const stop = bindMessages(options);
    return { client, socket, reads, api, stop, options,
        ready: () => socket.emit('socket:ready', info),
        get feed() { return feed; },
        state: () => client.getQueryData(feed.key),
        finish: async messages => {
            await tick();
            reads.at(-1).resolve({ data: { messages } });
            await tick();
        }
    };
}

test('MSG-001/008 authoritative ready required, reject mismatches', () => {
    const t = setup();
    for (const patch of [{ userId: 'bad' }, { role: 'Admin' }, { committeeId: 'c'.repeat(24) }]) {
        t.socket.emit('socket:ready', { ...info, ...patch });
        assert.ok(!t.feed);
    }
    assert.equal(t.reads.length, 0);
    t.ready();
    assert.deepEqual(t.feed.key, ['messages', user.id, 'test-session', user.role, user.committee]);
    t.socket.emit('session:revoked');
    assert.equal(t.feed, null);
});

test('MSG-004/010 event off-route, replay cleanup and old listener', () => {
    const t = setup();
    t.ready();
    const old = t.socket.listeners('message:new')[0];
    t.stop();
    const stop = bindMessages({ ...t.options, initial: info });
    t.ready();
    t.socket.emit('disconnect');
    t.ready();
    old(row());
    assert.equal(t.state(), undefined);
    assert.equal(t.socket.listenerCount('message:new'), 1);
    t.socket.emit('message:new', row(2));
    const retained = t.state().messages[0];
    t.socket.emit('message:new', row());
    assert.equal(t.state().messages[1], retained);
    assert.equal(t.reads.length, 0);
    stop();
    assert.equal(t.socket.listenerCount('message:new'), 0);
});

test('MSG-009 session replacement ignores late GET, send and socket callbacks', async () => {
    const t = setup();
    t.ready();
    t.feed.load();
    const post = Promise.withResolvers();
    t.api.post = () => post.promise;
    const sending = t.feed.send({ body: 'hello', clientMessageId: 'x' });
    await tick();
    const old = t.socket.listeners('message:new')[0];
    const key = t.feed.key;
    t.stop();
    bindMessages({ ...t.options, sessionId: 'second', initial: info });
    old(row());
    await t.finish([row()]);
    post.resolve({ data: { message: { ...row(), clientMessageId: 'x' } } });
    assert.equal(await sending, false);
    assert.equal(t.client.getQueryData(key), undefined);
    assert.equal(t.state(), undefined);
});

test('MSG-003 idle 60 seconds, repeated opens and healthy ready do not reload', async context => {
    const t = setup();
    t.ready();
    t.feed.load();
    await t.finish([]);
    context.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
    context.mock.timers.tick(60000);
    t.ready();
    t.feed.load();
    await tick();
    assert.equal(t.reads.length, 1);
});

test('MSG-010 reconnect on same socket rejects the previous connection handler', () => {
    const t = setup();
    t.ready();
    const previous = t.socket.listeners('message:new')[0];
    t.socket.emit('disconnect');
    t.ready();
    previous(row());
    assert.equal(t.state(), undefined);
    t.socket.emit('message:new', row(2));
    assert.deepEqual(t.state().messages, [row(2)]);
});

test('MSG-009 HTTP access denial clears the scope and listener', async () => {
    const t = setup();
    t.ready();
    t.socket.emit('message:new', row());
    const key = t.feed.key;
    t.feed.load();
    await tick();
    t.reads[0].reject({ response: { status: 403 } });
    await tick();
    assert.equal(t.feed, null);
    assert.equal(t.client.getQueryData(key), undefined);
    assert.equal(t.socket.listenerCount('message:new'), 0);
});

test('MSG-003/012 page and provider have no polling or post-send history reload', async () => {
    const { readFile } = await import('node:fs/promises');
    const source = file => readFile(new URL('../src/' + file, import.meta.url), 'utf8');
    const page = await source('pages/Messages.jsx');
    const provider = await source('context/MessageContext.jsx');
    assert.doesNotMatch(page + provider, /setInterval|refetchInterval|api\.get\(/);
    const send = page.indexOf('async function send');
    const markup = page.indexOf('<div className="chat"', send);
    assert(send > 0 && markup > send);
    assert.doesNotMatch(page.slice(send, markup), /\.load\(|refetch\(/);
    assert.doesNotMatch(provider, /socket\.io-client|\.connect\(/);
});
