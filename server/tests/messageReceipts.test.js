import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregate, createReceiptHandlers, firstAck } from '../controllers/messageReceipts.js';

const admin = 'a'.repeat(24), member = 'b'.repeat(24), other = 'c'.repeat(24);
const cid = 'd'.repeat(24), mid = '1'.repeat(24), legacy = '2'.repeat(24);
const foreign = '3'.repeat(24), privateId = '4'.repeat(24);
const committee = { _id: cid, admin };
const people = [admin, member, other].map((_id, i) => ({
    _id, role: i ? 'Member' : 'Admin', committee: cid, active: true, name: 'Test ' + i
}));
const messages = [
    { _id: mid, sender: admin, committee: cid, type: 'group' },
    { _id: legacy, sender: admin, committee: cid, type: 'group' },
    { _id: foreign, sender: admin, committee: foreign, type: 'group' },
    { _id: privateId, sender: admin, committee: cid, type: 'private' }
];
function matches(row, query) {
    return Object.entries(query).every(([key, value]) => {
        if (key === '$or') return value.some(branch => matches(row, branch));
        if (value?.$in) return value.$in.includes(row[key]);
        if (value?.$ne) return row[key] !== value.$ne;
        return row[key] === value;
    });
}
function mockModel(rows) {
    const find = query => rows.filter(row => matches(row, query));
    const result = value => ({ select: () => ({ lean: async () => structuredClone(value) }) });
    return {
        find: q => result(find(q)), findOne: q => result(find(q)[0]),
        countDocuments: async q => find(q).length,
        updateMany: async (q, pipeline) => {
            const records = find(q);
            const now = new Date();
            for (const item of records) {
                const set = pipeline[0].$set;
                if (set.deliveredAt.$ifNull[1] === '$$NOW') item.deliveredAt ??= now;
                if (set.readAt === '$$NOW') item.readAt = now;
            }
            return { modifiedCount: records.length };
        }
    };
}
function setup() {
    const rows = [member, other].map(user => ({
        message: mid, user, committee: cid, deliveredAt: null, readAt: null
    }));
    const events = [];
    const ns = { sockets: new Map(), adapter: { rooms: new Map() } };
    for (const person of people) {
        const id = person._id;
        ns.adapter.rooms.set('committee:' + cid + ':user:' + id, new Set([id]));
        ns.sockets.set(id, { connected: true, handshake: { auth: { token: id } },
            data: { ready: true, userId: id, committeeId: cid, role: person.role, sessionId: id },
            emit: (event, body) => events.push({ id, event, body }) });
    }
    const handlers = createReceiptHandlers({
        Message: mockModel(messages), MessageReceipt: mockModel(rows), User: mockModel(people),
        getMessagingCommittee: async () => committee,
        verifySessionToken: async id => ({ user: people.find(u => u._id === id), session: { sessionId: id } })
    });
    async function call(userId, body = {}, options = {}) {
        const user = { ...people.find(p => p._id === userId), ...options.user };
        const session = { user: userId, expiresAt: new Date(Date.now() + 60000),
            sessionId: options.device || 'device', ...options.session };
        const auth = { sid: session.sessionId, role: user.role, id: userId, ...options.auth };
        const req = { user, session, auth, app: { get: () => ({ of: () => ns }) },
            body: { committeeId: cid, ...body }, params: { id: options.info } };
        const res = { code: 200, status(n) { this.code = n; return this; },
            json(data) { return { code: this.code, data }; } };
        return handlers[options.info ? 'info' : 'receipts'](req, res);
    }
    return { rows, call, ns, events };
}

test('RC01 active user, session, role, committee and bounded ID validation', async () => {
    const t = setup();
    for (const opts of [{ user: { active: false } }, { user: { committee: foreign } },
        { auth: { sid: 'different' } }, { auth: { id: other } }, { auth: { role: 'Admin' } },
        { session: { revokedAt: new Date() } }, { session: { expiresAt: new Date(0) } }]) {
        assert.equal((await t.call(member, { read: [mid] }, opts)).code, 403);
    }
    assert.equal((await t.call(member, { committeeId: foreign, read: [mid] })).code, 403);
    for (const read of [[{ $ne: null }], [1], 'bad', Array(501).fill(mid)]) {
        assert.equal((await t.call(member, { read })).code, 400);
    }
    assert.ok(t.rows.every(row => !row.readAt));
});

test('RC01 sender, non-recipient, private, foreign and legacy cannot create or alter receipts', async () => {
    const t = setup();
    t.rows.pop();
    for (const user of [admin, other]) await t.call(user, { read: [mid], userId: member });
    await t.call(member, { read: [privateId, foreign, legacy] });
    assert.equal(t.rows.length, 1);
    assert.equal(t.rows[0].readAt, null);
    assert.deepEqual((await t.call(member, { summary: [mid] })).data.statuses, []);
});

test('RC02 atomic server clock, first timestamps, read implies delivery and device idempotency', async () => {
    const t = setup();
    const ack = firstAck(cid, member, [mid], true);
    assert.deepEqual(ack.filter, { committee: cid, user: member, message: { $in: [mid] }, readAt: null });
    assert.deepEqual(ack.update[0].$set, { deliveredAt: { $ifNull: ['$deliveredAt', '$$NOW'] },
        readAt: '$$NOW', updatedAt: '$$NOW' });
    const first = await t.call(member, { delivered: [mid, mid], deliveredAt: '2001', userId: other });
    assert.equal(first.data.unreadMessages, 1);
    const delivered = t.rows[0].deliveredAt;
    assert.ok(delivered instanceof Date);
    assert.equal(t.rows[1].deliveredAt, null);
    const responses = await Promise.all(['phone', 'desktop'].map(device =>
        t.call(member, { read: [mid], readAt: '2001' }, { device })));
    assert.ok(responses.every(r => r.data.unreadMessages === 0));
    const read = t.rows[0].readAt;
    await t.call(member, { delivered: [mid], read: [mid] });
    assert.equal(t.rows[0].deliveredAt, delivered);
    assert.equal(t.rows[0].readAt, read);
    assert.ok(read >= delivered);
    assert.equal((await t.call(other)).data.unreadMessages, 1);
    await t.call(other, { read: [mid] });
    assert.equal(t.rows[1].deliveredAt, t.rows[1].readAt);
});

test('RC02 all-recipient status, zero, legacy and inconsistent evidence', async () => {
    const t = setup();
    const statuses = async () => (await t.call(admin, { summary: [mid, legacy] })).data.statuses.map(s => s.status);
    await t.call(member, { read: [mid] });
    assert.deepEqual(await statuses(), ['Sent', 'Sent']);
    await t.call(other, { delivered: [mid] });
    assert.deepEqual(await statuses(), ['Delivered', 'Sent']);
    await t.call(other, { read: [mid] });
    assert.deepEqual(await statuses(), ['Read', 'Sent']);
    assert.equal(aggregate([], admin), 'Sent');
    assert.equal(aggregate([...t.rows, t.rows[0]], admin), 'Sent');
    assert.equal(aggregate([{ ...t.rows[0], user: admin }], admin), 'Sent');
});

test('RC03 only sender can see scoped recipient details, deleted identity stays in snapshot', async () => {
    const t = setup();
    for (const [user, info] of [[member, mid], [admin, foreign], [admin, privateId], [admin, 'bad']]) {
        assert.equal((await t.call(user, {}, { info })).code, 404);
    }
    await t.call(member, { read: [mid] });
    t.rows.push({ message: mid, committee: cid, user: '9'.repeat(24), deliveredAt: null, readAt: null });
    const { data } = await t.call(admin, {}, { info: mid });
    assert.equal(data.recipients.length, 3);
    assert.equal(data.recipients[0].name, 'Test 1');
    assert.ok(data.recipients[0].readAt);
    assert.equal(data.recipients[2].name, null);
    assert.deepEqual(Object.keys(data.recipients[0]).sort(), ['deliveredAt', 'name', 'readAt', 'userId']);
});

test('RC03 scoped socket invalidation excludes unrelated, stale and duplicate recipients', async () => {
    const t = setup();
    await t.call(member, { delivered: [mid] });
    await t.call(member, { delivered: [mid] });
    assert.deepEqual(t.events, [{ id: admin, event: 'message:delivered',
        body: { userId: admin, committeeId: cid, messageIds: [mid] } }]);
    t.ns.sockets.get(admin).data.sessionId = 'expired';
    await t.call(member, { read: [mid] });
    assert.equal(t.events.length, 2);
    assert.equal(t.events[1].event, 'message:unread');
    assert.equal(t.events[1].id, member);
    assert.deepEqual(t.events[1].body.messageIds, []);
});

test('RC01 actual POST routes run protect before the receipt handlers', async () => {
    const { default: router } = await import('../routes/index.js');
    const { protect } = await import('../middleware/auth.js');
    for (const path of ['/messages/receipts', '/messages/:id/info']) {
        const route = router.stack.find(layer => layer.route?.path === path)?.route;
        assert.equal(route.methods.post, true);
        assert.equal(route.stack[0].handle, protect);
    }
});