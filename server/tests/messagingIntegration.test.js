// node --experimental-test-module-mocks --test tests/messagingIntegration.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User, Committee, Session, Message, MessageReceipt } from '../models/index.js';
import { protect } from '../middleware/auth.js';
import { sendMessage, getMessages } from '../controllers/appController.js';
import { disconnectRevokedSession } from '../socket/sessionDisconnect.js';
import { mergeRows } from '../../client/src/utils/messageCache.js';

const { io: connect } = createRequire(new URL('../../client/package.json', import.meta.url))('socket.io-client');
const id = n => String(n).repeat(24);
const admin = { _id: id(1), role: 'Admin', active: true };
const member = { _id: id(2), role: 'Member', committee: id(4), active: true };
const other = { ...member, _id: id(3), committee: id(5) };
const group = { _id: id(4), admin: admin._id };
const response = () => ({
    status(code) { this.code = code; return this; },
    json(value) { this.data = value; return this; }
});

test('M2.9 loopback with synthetic persistence', { timeout: 15000 }, async t => {
    process.env.JWT_SECRET = randomUUID();
    t.mock.module('../socket/presenceEngine.js', {
        exports: { registerAdminConnection: async () => ({}) }
    });
    const { setupSocket } = await import('../socket/index.js');
    const http = createServer();
    const io = new Server(http, { serveClient: false });
    setupSocket(io);
    await new Promise(resolve => http.listen(0, '127.0.0.1', resolve));
    const clients = [];
    t.after(async () => {
        clients.forEach(c => c.close());
        await io.close();
        delete process.env.JWT_SECRET;
    });
    const records = new Map([admin, member, other].map(u => [u._id, u]));
    const revoked = new Set();
    const mock = (obj, key, fn) => t.mock.method(obj, key, fn);
    mock(User, 'findById', key => records.get(key));
    mock(Session, 'findOne', q => revoked.has(q.sessionId) ? null :
        {
            sessionId:q.sessionId,
            generation:0,
            rotation:0,
            pinSet:true,
            enroll:false,
            locked:false,
            revokedAt:null,
            expiresAt:new Date(Date.now()+60000),
            activeUntil:new Date(Date.now()+60000),
            absoluteUntil:new Date(Date.now()+60000)
        });
    const query = value => ({ select: () => value, then: resolve => resolve(value) });
    let ownsCommittee = true;
    mock(Committee, 'exists', q => ownsCommittee && q._id === group._id && q.admin === admin._id);
    mock(Committee, 'find', q => ({limit: () => q.admin === admin._id ? [group] : []}));
    mock(Committee, 'findOne', q => query(q.admin === admin._id ? group : null));
    mock(Committee, 'findById', key => query({ _id: key }));
    const sign = (user, sid) => jwt.sign({ id: user._id, role: user.role, sid, gen:0 },
        process.env.JWT_SECRET, { expiresIn: 60 });
    async function open(user, sid, event = 'socket:ready') {
        const c = connect('http://127.0.0.1:' + http.address().port, {
            transports: ['websocket'], forceNew: true, reconnection: false,
            auth: { token: sign(user, sid) }
        });
        clients.push(c);
        const [data] = await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(Error(sid + ' missing ' + event)), 3500);
            c.once(event, value => { clearTimeout(timer); resolve([value]); });
            if (event !== 'connect_error') c.once('connect_error', e => {
                clearTimeout(timer);
                reject(Error(sid + ' ' + e.message));
            });
        });
        if (event === 'socket:ready') assert.deepEqual(data, {
            userId: user._id, committeeId: user.committee ?? group._id, role: user.role
        });
        if (event === 'connect_error') assert.equal(data.message, 'Unauthorized socket connection');
        if (event === 'session:revoked') assert.equal(data.reason, 'session_changed');
        return c;
    }
    const a = await open(admin, 'a');
    const b = await open(member, 'b');
    const tab = await open(member, 'b');
    const device = await open(member, 'device');
    const foreign = await open(other, 'foreign');
    const leaks = [];
    foreign.on('message:new', row => leaks.push(row));

    await t.test('IN01 IN02 IN06 IN07 IN08 controller → socket → cache plus history overlap', async () => {
        const rows = [], receipts = [];
        let committed = false, fail = false;
        const txn = {
            async withTransaction(work) { committed = false; await work(); committed = true; },
            endSession() {}
        };
        mock(mongoose, 'startSession', () => txn);
        mock(User, 'find', filter => ({ select: () => ({ session(s) {
            assert.equal(s, txn);
            assert.equal(filter.active, true);
            assert.equal(filter.$or[1].committee, group._id);
            return [admin, member].filter(u => u._id !== filter._id.$ne);
        } }) }));
        mock(Message, 'findOne', filter => ({ session: () => rows.find(r =>
            r.clientMessageId === filter.clientMessageId && r.sender._id === filter.sender) }));
        mock(Message, 'create', ([data], options) => {
            assert.equal(options.session, txn);
            const now = new Date().toISOString();
            const row = { ...data, _id: id(rows.length + 6), createdAt: now, updatedAt: now,
                sender: { ...records.get(data.sender), name: 'Fixture' },
                populate() { assert.ok(committed); return this; } };
            rows.push(row);
            return [row];
        });
        mock(MessageReceipt, 'insertMany', (items, options) => {
            assert.equal(options.session, txn);
            if (fail) throw Error('fixture abort');
            receipts.push(...items);
        });
        mock(Message, 'find', filter => {
            assert.deepEqual(filter, { committee: group._id, type: 'group' });
            return { populate() { return this; }, sort() { return this; },
                limit(n) { assert.equal(n, 500); return this; },
                lean: () => JSON.parse(JSON.stringify(rows)).reverse() };
        });
        const post = (user, body, extra) => sendMessage({
            user, body: { body, clientMessageId: 'same', ...extra }, app: { get: () => io }
        }, response());
        const observed = [];
        b.on('message:new', m => observed.push(m));
        for (const [sender, receiver] of [[admin, b], [member, a]]) {
            const live = once(receiver, 'message:new', { signal: AbortSignal.timeout(2500) });
            assert.equal((await post(sender, 'hello')).code, 201);
            const [event] = await live;
            assert.equal(event.sender._id, sender._id);
            assert.equal((await post(sender, 'hello')).code, 200);
            assert.equal((await post(sender, 'changed')).code, 409);
            const history = await getMessages({ user: member }, response());
            const merged = mergeRows([event], history.data.messages, group._id);
            assert.deepEqual(merged.messages, history.data.messages);
        }
        assert.deepEqual(receipts.map(r => r.user), [member._id, admin._id]);
        assert.equal((await post(member, 'private', { recipient: admin._id })).code, 400);
        fail = true;
        await assert.rejects(post(member, 'abort', { clientMessageId: 'abort' }), /fixture abort/);
        // Ordered barrier on both transports, including the negative assertions.
        const barrier = Promise.all([b, foreign].map(c => once(c, 'barrier')));
        io.emit('barrier');
        await barrier;
        assert.equal(observed.length, 2);
        assert.deepEqual(leaks, []);
    });

    await t.test('IN05 IN06 revoke two tabs, preserve second device, deny stale HTTP/socket', async () => {
        revoked.add('b');
        const closed = [b, tab].map(c => once(c, 'session:revoked'));
        assert.equal(await disconnectRevokedSession(io, 'b'), 2);
        await Promise.all(closed);
        assert.ok(device.connected);
        await open(member, 'b', 'connect_error');
        const res = response();
        await protect({ headers: { authorization: 'Bearer ' + sign(member, 'b') } }, res, assert.fail);
        assert.equal(res.code, 401);
    });

    await t.test('IN06 reject stale admin ownership', async () => {
        ownsCommittee = false;
        await open(admin, 'removed', 'session:revoked');
    });

    await t.test('IN06 reassignment between authentication and room join rejects stale membership', async () => {
        let reads = 0;
        const lookup = t.mock.method(User, 'findById', () =>
            ++reads === 1 ? member : { ...member, committee: other.committee });
        try {
            await open(member, 'moving', 'session:revoked');
        } finally { lookup.mock.restore(); }
    });
});
