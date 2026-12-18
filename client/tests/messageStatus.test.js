import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient } from '@tanstack/react-query';
import MessageStatus, { outgoingIndicators } from '../src/components/MessageStatus.js';
import { bindMessages } from '../src/utils/messageCache.js';
import { createOutbox } from '../src/utils/messageOutbox.js';
import { outcome } from '../src/utils/messageRetry.js';

const userId = 'a'.repeat(24), committeeId = 'b'.repeat(24), other = 'c'.repeat(24);
const queued = { userId, committeeId, clientMessageId: '12345678-1234-4abc-9123-123456789abc',
    body: 'hello', state: 'pending', createdAt: '2026-01-01T00:00:00.000Z' };
const message = { _id: '1'.repeat(24), sender: { _id: userId, role: 'Member', name: 'Test' },
    type: 'group', committee: committeeId, body: queued.body,
    clientMessageId: queued.clientMessageId, createdAt: queued.createdAt };
const indicators = (messages, rows) => outgoingIndicators(messages, rows, userId, committeeId);
const render = status => renderToStaticMarkup(createElement(MessageStatus, { status }));
const http = status => ({ response: { status } });

test('ST01 icons, labels and tooltips including synthetic Delivered and Read fixtures', () => {
    for (const [status, icon, color] of [
        ['Pending', 'clock', 'var(--msg-muted'], ['Sent', 'check', 'var(--msg-muted'],
        ['Delivered', 'check-check', 'var(--msg-muted'], ['Read', 'check-check', 'var(--msg-read'],
        ['Failed', '(circle-alert|alert-circle)', 'var(--msg-error']
    ]) {
        const html = render(status);
        assert.match(html, new RegExp('lucide-' + icon + '(?:"| )'));
        assert.ok(html.includes('color:' + color));
        assert.ok(html.includes('aria-label="' + status + '"'));
        assert.ok(html.includes('title="' + status + ' — '));
        assert.match(html, /role="img"/);
        assert.match(html, /aria-hidden="true"/);
    }
    assert.equal(render('unknown'), '');
});

test('ST02 no status inferred from connectivity, time or fabricated receipt fields', () => {
    const flags = { online: true, delivered: true, read: true, status: 'Read' };
    assert.equal(indicators([], [{ ...queued, ...flags }]).local[0].status, 'Pending');
    const result = indicators([{ ...message, ...flags }], []);
    assert.deepEqual([...result.sent], [message._id]);
    assert.equal(result.local.length, 0);
});

test('ST02 only permanent M2.5 rejection is Failed', () => {
    for (const code of [undefined, 401, 403, 408, 425, 429, 500, 503, 400, 409, 422]) {
        const retry = outcome(code ? http(code) : Error('timeout'), 1, 100);
        const result = indicators([], [{ ...queued, retry }]);
        assert.equal(result.local[0].status, [400, 409, 422].includes(code) ? 'Failed' : 'Pending');
        assert.equal(result.local[0].row.clientMessageId, queued.clientMessageId);
    }
    assert.equal(indicators([], [{ ...queued, retry: { kind: 'lease' } }]).local[0].status, 'Pending');
});

test('ST02 restored outbox keeps stop and waiting states distinct', async () => {
    const saved = [queued, { ...queued, clientMessageId: queued.clientMessageId.replace('1', '2'),
        retry: outcome(http(409), 0, 100) }];
    const box = createOutbox({ userId, committeeId, current: () => true,
        store: { list: async () => structuredClone(saved) } });
    await box.restored;
    assert.deepEqual(indicators([], box.snapshot().rows).local.map(r => r.status), ['Pending', 'Failed']);
    box.dispose();
    assert.deepEqual(box.snapshot().rows, []);
});

test('ST03 matching confirmation hides queued copy before cleanup, preserving other scopes', () => {
    const failed = { ...queued, retry: outcome(http(400), 0, 0) };
    assert.deepEqual(indicators([message], [failed]).local, []);
    for (const patch of [{ committee: other }, { sender: { _id: other } },
        { type: 'private' }, { sender: null }, { _id: undefined }]) {
        const result = indicators([{ ...message, ...patch }], [queued]);
        assert.equal(result.sent.size, 0);
        assert.equal(result.local.length, 1);
    }
    assert.equal(indicators([{ ...message, body: 'different' }], [queued]).local.length, 1);
    assert.deepEqual(indicators([], [{ ...queued, userId: other }, { ...queued, committeeId: other }]).local, []);
});

function setup() {
    const client = new QueryClient();
    const socket = Object.assign(new EventEmitter(), { connected: true });
    const response = Promise.withResolvers();
    let feed;
    const stop = bindMessages({ socket, client, api: { post: () => response.promise },
        user: { id: userId, role: 'Member', committee: committeeId }, sessionId: 'session',
        initial: { userId, committeeId, role: 'Member' }, authorized: () => true,
        publish: value => { feed = value; } });
    return { feed, socket, response, stop, rows: () => client.getQueryData(['messages', userId,
        'session', 'Member', committeeId])?.messages ?? [] };
}

test('ST03 Pending to Sent happens once for either API or event order', async () => {
    for (const first of [true, false]) {
        const t = setup();
        const sending = t.feed.send({ body: queued.body, clientMessageId: queued.clientMessageId });
        assert.equal(indicators(t.rows(), [queued]).local[0].status, 'Pending');
        if (first) t.socket.emit('message:new', message);
        t.response.resolve({ data: { message } });
        assert.equal(await sending, true);
        t.socket.emit('message:new', message);
        assert.equal(t.rows().length, 1);
        const view = indicators(t.rows(), [queued]);
        assert.equal(view.sent.size, 1);
        assert.equal(view.local.length, 0);
        t.stop();
    }
});

test('ST03 late response and event after revocation cannot show Sent', async () => {
    const t = setup();
    const sending = t.feed.send({ body: queued.body, clientMessageId: queued.clientMessageId });
    t.socket.emit('session:revoked');
    t.response.resolve({ data: { message } });
    t.socket.emit('message:new', message);
    assert.equal(await sending, false);
    assert.equal(indicators(t.rows(), []).sent.size, 0);
    t.stop();
});
