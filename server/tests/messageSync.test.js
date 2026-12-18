import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { changePage, createMessageSync, seal, unseal, mongoSource } from '../controllers/messageSync.js';

const uid = 'a'.repeat(24), cid = 'b'.repeat(24), other = 'c'.repeat(24);
const id = n => String(n).padStart(24, '0');
const stamp = (i = 1) => new mongoose.mongo.Timestamp({ t: 12345, i });
const position = { startAtOperationTime: stamp() };
const event = (n, receipt = false) => ({
    _id: { _data: 'token-' + n }, clusterTime: stamp(2),
    fullDocument: receipt ? { message: id(n) } : { _id: id(n) },
    ns: { coll: receipt ? 'receipts' : 'messages' }
});

function journal(events = []) {
    let closed = 0;
    return {
        receipts: 'receipts', watermark: async () => stamp(3),
        snapshot: async () => ({ ids: [] }),
        get closed() { return closed; },
        watch(committee, start) {
            assert.equal(committee, cid);
            let index = start.resumeAfter
                ? 1 + events.findIndex(row => row._id._data === start.resumeAfter._data) : 0;
            return {
                tryNext: async () => events[index++] || null,
                resumeToken: { _data: 'high-water' },
                close: async () => { closed++; }
            };
        }
    };
}

test('SY01 cursor preserves BSON time and token and rejects tampering or scope changes', () => {
    const scope = [uid, 'Member', 'session', cid];
    const value = { position, end: stamp(2), resumeAfter: event(1)._id };
    const token = seal(scope, value);
    assert.equal(unseal(scope, token).position.startAtOperationTime.compare(stamp()), 0);
    assert.deepEqual(unseal(scope, token).resumeAfter, value.resumeAfter);
    for (let i = 0; i < scope.length; i++) {
        const changed = [...scope];
        changed[i] = 'other';
        assert.equal(unseal(changed, token), null);
    }
    for (const bad of [null, 'bad', token + 'x', 'x'.repeat(8193)]) assert.equal(unseal(scope, bad), null);
});

test('SY02 705 events at the same cluster time, transaction tokens and fixed upper fence', async () => {
    const events = Array.from({ length: 705 }, (_, n) => event(n + 1));
    events.push({ ...event(706), clusterTime: stamp(4) });
    const source = journal(events);
    let checkpoint = { position };
    const ids = [];
    for (let n = 0; n < 10; n++) {
        const page = await changePage(source, cid, checkpoint);
        assert.ok(page.ids.length <= 100);
        ids.push(...page.ids);
        checkpoint = unseal([uid], seal([uid], page.next));
        if (!page.more) break;
    }
    assert.deepEqual(ids, events.slice(0, 705).map(e => e.fullDocument._id));
    assert.equal(source.closed, 8);
    assert.equal(checkpoint.position.resumeAfter._data, 'token-705');
    source.watermark = async () => stamp(5);
    const last = await changePage(source, cid, checkpoint);
    assert.deepEqual(last.ids, [id(706)]);
    assert.equal(last.next.position.resumeAfter._data, 'high-water');
});

test('SY02 fallback pages a frozen keyset then replays concurrent inserts from before scan', async () => {
    const source = journal([event(901)]);
    const rows = Array.from({ length: 607 }, (_, i) => id(i + 1));
    const snapshot = [];
    source.snapshot = async (committee, after, last = rows.at(-1)) => {
        assert.equal(committee, cid);
        const available = rows.filter(k => (!after || k > after) && k <= last);
        return { ids: available.slice(0, 100), more: available.length > 100, last };
    };
    let cursor = null;
    while (!cursor || cursor.snapshot) {
        const page = await changePage(source, cid, cursor);
        snapshot.push(...page.ids);
        cursor = page.next;
        if (rows.length === 607) rows.push(id(901));
    }
    assert.equal(snapshot.length, 607);
    assert.equal(cursor.replay, true);
    assert.deepEqual((await changePage(source, cid, cursor)).ids, [id(901)]);
});

function harness(source, rows = [], receipts = []) {
    const chain = value => ({
        readConcern() { return this; }, populate() { return this; }, select() { return this; },
        lean: async () => value, then(resolve) { resolve(value); }
    });
    const Message = { find(q) {
        assert.equal(q.committee, cid);
        assert.equal(q.type, 'group');
        return chain(rows.filter(m => q._id.$in.includes(m._id)));
    } };
    const MessageReceipt = {
        find(q) {
            assert.equal(q.committee, cid);
            return chain(receipts.filter(r => q.message.$in.includes(r.message)));
        },
        countDocuments(q) {
            assert.deepEqual(q, { user: uid, readAt: null, committee: cid });
            return chain(12);
        }
    };
    const routes = createMessageSync({ Message, MessageReceipt, source,
        getMessagingCommittee: async () => ({ _id: cid }) });
    const req = {
        user: { active: true, role: 'Member', _id: uid, committee: cid },
        auth: { id: uid, role: 'Member', sid: 'session' },
        session: { sessionId: 'session', user: uid, expiresAt: new Date(Date.now() + 60000) }
    };
    return {
        baseline: () => routes.baseline(req, cid),
        call: (cursor, overrides = {}) => routes.sync({ ...req, body: { cursor, committeeId: cid }, ...overrides },
            { code: 200, status(n) { this.code = n; return this; }, json(data) { return { code: this.code, data }; } })
    };
}

test('SY01 scoped route rejects stale session, inactive account and committee mismatch', async () => {
    const h = harness(journal());
    for (const patch of [{ session: null }, { auth: { sid: 'old' } }, { user: { active: false } },
        { body: { committeeId: other } }]) assert.equal((await h.call(null, patch)).code, 403);
    const { default: router } = await import('../routes/index.js');
    const { protect } = await import('../middleware/auth.js');
    const route = router.stack.find(l => l.route?.path === '/messages/sync').route;
    assert.ok(route.methods.post);
    assert.equal(route.stack[0].handle, protect);
});

test('SY03 receipt changes on old messages yield scoped aggregates without bodies and fresh unread', async () => {
    const source = journal([event(12, true), event(13, true), event(14)]);
    const h = harness(source, [12, 13, 14].map(n => ({
        _id: id(n), sender: { _id: n === 13 ? other : uid }
    })), [{ message: id(12), user: other, deliveredAt: new Date(1), readAt: new Date(2) }]);
    const { data } = await h.call(await h.baseline());
    assert.deepEqual(data.messages.map(m => m._id), [id(14)]);
    assert.deepEqual(data.statuses, [{ messageId: id(12), status: 'Read' }, { messageId: id(14), status: 'Sent' }]);
    assert.equal(data.unreadMessages, 12);
    assert.equal(data.incomplete, true);
});

test('SY03 missing, invalid and expired cursors use explicit fallback and fail closed on unavailable evidence', async () => {
    const source = journal();
    const h = harness(source);
    const cursor = await h.baseline();
    source.watch = () => { throw Object.assign(Error('oplog expired'), { code: 286 }); };
    for (const token of [undefined, 'invalid', cursor]) {
        const { data } = await h.call(token);
        assert.ok(data.fallback && data.more);
        assert.equal((await h.call(data.cursor)).code, 503);
    }
    const lost = harness(journal([event(9)]));
    assert.equal((await lost.call(await lost.baseline())).code, 503);
    source.watermark = async () => { throw Error('offline'); };
    assert.equal(await h.baseline(), null);
    assert.equal((await h.call(null)).code, 503);
});

test('SY03 native adapter requests a scoped journal, majority anchor and limited batches', async () => {
    let args;
    const db = {
        command: async cmd => {
            assert.equal(cmd.readConcern.level, 'majority');
            return { operationTime: stamp() };
        },
        watch: (...input) => { args = input; }
    };
    const source = mongoSource({ collection: { name: 'messages' }, db: { db } }, { collection: { name: 'receipts' } });
    source.watch(cid, { startAtOperationTime: await source.watermark() });
    const [pipeline, options] = args;
    assert.equal(options.batchSize, 100);
    assert.equal(options.fullDocument, 'updateLookup');
    for (const clause of pipeline[0].$match.$or.slice(0, 2)) assert.equal(clause['fullDocument.committee'], cid);
});

test('SY02 new recovery extends an interrupted page fence through a later gap', async () => {
    const events = Array.from({ length: 101 }, (_, i) => event(i + 1));
    events[100].clusterTime = stamp(7);
    const source = journal(events);
    const rows = events.map(e => ({ _id: e.fullDocument._id, sender: { _id: other } }));
    const h = harness(source, rows);
    const initial = await h.baseline();
    const first = await h.call(initial);
    assert.equal(first.data.messages.length, 100);
    assert.equal(first.data.more, true);
    source.watermark = async () => stamp(8);
    const continued = await h.call(first.data.cursor);
    assert.deepEqual(continued.data.messages, []);
    const resumed = await h.call(null, { body: {
        cursor: first.data.cursor, committeeId: cid, begin: true
    } });
    assert.deepEqual(resumed.data.messages, rows.slice(100));
});
test('SY01 verified anchor returns only a scoped cursor without history or receipt download', async () => {
    const source = journal();
    const h = harness(source);
    const result = await h.call(null, { body: { anchor: true, committeeId: cid } });
    assert.equal(result.code, 200);
    assert.deepEqual(Object.keys(result.data).sort(), ['committeeId', 'cursor', 'userId']);
    assert.ok(unseal([uid, 'Member', 'session', cid], result.data.cursor).position.startAtOperationTime);
    assert.equal(source.closed, 0);
});