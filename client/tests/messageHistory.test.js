import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { QueryClient } from '@tanstack/react-query';
import { bindMessages, createSender } from '../src/utils/messageCache.js';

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

test('MSG-001/002/007 partial cache, concurrent reads, slow GET and eviction', async () => {
    const t = setup();
    t.ready();
    t.socket.emit('message:new', row(2));
    assert.ok(!t.state().initialized);
    assert.equal(t.feed.load(), t.feed.load());
    t.socket.emit('message:new', row(3));
    await t.finish([row()]);
    assert.deepEqual(t.state().messages, [row(), row(2), row(3)]);
    assert.equal(t.state().initialized, true);
    t.feed.load();
    assert.equal(t.reads.length, 1);
    t.client.clear();
    t.feed.load();
    await t.finish([]);
    assert.equal(t.reads.length, 2);
    assert.equal(t.state().initialized, true);
});

test('MSG-002 failure preserves events, explicit retry and clear guards', async () => {
    const t = setup();
    t.ready();
    t.socket.emit('message:new', row());
    t.feed.load();
    await tick();
    t.reads[0].reject(new Error());
    await tick();
    assert.ok(t.state().error);
    assert.equal(t.state().messages.length, 1);
    assert.equal(t.reads.length, 1);
    t.feed.load(true);
    await tick();
    t.client.clear();
    await t.finish([row()]);
    assert.equal(t.state(), undefined);
});

test('MSG-006 both POST/event orders, 409, UUID reuse and double click', async () => {
    for (const first of [true, false]) {
        const t = setup();
        t.ready();
        let count = 0;
        const submit = createSender(t.feed, () => String(++count));
        const message = { ...row(), clientMessageId: '1' };
        t.api.post = async () => { throw Object.assign(new Error('conflict'), { response: { status: 409 } }); };
        await assert.rejects(submit('hello'), /conflict/);
        t.api.post = async (path, pending) => {
            assert.equal(path, '/messages');
            assert.equal(pending.clientMessageId, '1');
            if (first) t.socket.emit('message:new', message);
            return { status: first ? 200 : 201, data: { message } };
        };
        const sending = submit('hello');
        assert.equal(await submit('hello'), false);
        assert.equal(await sending, true);
        if (!first) t.socket.emit('message:new', message);
        assert.equal(t.state().messages.length, 1);
        assert.equal(t.reads.length, 0);
        assert.equal(count, 1);
    }
});

test('MSG-011 disconnected first read, overlapping gaps and failed recovery', async () => {
    const t = setup();
    t.ready();
    t.socket.emit('disconnect');
    t.feed.load();
    await tick();
    assert.equal(t.reads.length, 1);
    t.ready();
    t.ready();
    await t.finish([row()]);
    assert.equal(t.state().stale, true);
    assert.equal(t.reads.length, 2);
    t.socket.emit('disconnect');
    t.ready();
    await t.finish([]);
    assert.equal(t.reads.length, 3);
    t.reads[2].reject(new Error());
    await tick();
    t.ready();
    await tick();
    assert.equal(t.reads.length, 3);
    assert.ok(t.state().error && t.state().stale);
    t.feed.load(true);
    await t.finish([row(2)]);
    assert.equal(t.state().stale, false);
    assert.equal(t.state().messages.length, 2);
});
