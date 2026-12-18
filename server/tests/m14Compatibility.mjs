// Called only inside m29Replica's disposable database and isolated Chrome profiles.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Message, MessageReceipt, Notification, User } from '../models/index.js';

export async function compatibility({ a, b, b2, c, api, send, until, group, member, io,
    admin, mobile, foreign, text }) {
    const indexes = async model => model.collection.indexes();
    const find = (rows, key) => rows.find(row => JSON.stringify(row.key) === JSON.stringify(key));
    const msg = find(await indexes(Message), { committee: 1, sender: 1, clientMessageId: 1 });
    const notifications = find(await indexes(Notification), { user: 1, message: 1 });
    const receipts = await indexes(MessageReceipt);
    assert(msg.unique && msg.partialFilterExpression.clientMessageId.$type === 'string');
    assert(notifications.unique && notifications.partialFilterExpression.message.$type === 'objectId');
    assert(find(receipts, { message: 1, user: 1 }).unique);
    for (const field of ['readAt', 'deliveredAt']) assert(find(receipts, { committee: 1, user: 1, [field]: 1 }));
    const common = { committee: group._id, sender: group.admin };
    const old = await Message.collection.insertOne({ ...common, type: 'private', body: 'old-only', recipient: member._id });
    const record = { ...common, user: member._id, type: 'message', message: old.insertedId, title: 'old-only' };
    const note = await Notification.create(record);
    await assert.rejects(Notification.create(record), { code: 11000 });
    console.log('PASS MC01 real indexes and legacy notification uniqueness');

    const system = await Notification.create({ user: member._id, committee: group._id, type: 'system', title: 'visible' });
    const list = await api(b, 'notifications');
    assert.deepEqual(list.notifications.map(n => n._id), [system.id]);
    const mark = (auth, item, code) => api(auth, 'notifications/' + item.id + '/read', {}, code, 'PATCH');
    await mark(b, note, 404);
    await mark(c, system, 404);
    const first = await mark(b, system, 200);
    assert(first.notification.readAt);
    assert.equal((await mark(b, system, 200)).notification.readAt, first.notification.readAt);
    assert.equal((await Notification.findById(note._id)).readAt, null);
    assert.equal((await api(b, 'messages')).messages.length, 0);
    assert.equal((await Message.collection.findOne({ _id: old.insertedId })).type, 'private');
    for (const body of [{ body: 'private', recipient: member.id }, { body: ' ' },
        { body: 'x'.repeat(2001) }, { body: 'ok', clientMessageId: 'x'.repeat(129) }]) {
        await api(a, 'messages', body, 400);
    }
    assert.equal(await Message.countDocuments({ type: 'group' }), 0);
    console.log('PASS MC02 private history, notifications, idempotent reads and invalid POSTs');

    const socket = auth => [...io.of('/').sockets.values()].find(s =>
        s.data.ready && s.data.sessionId === auth.sessionId);
    await until(() => socket(a) && socket(b) && socket(c));
    for (const auth of [a, b, c]) {
        const current = socket(auth);
        assert(current.rooms.has('user:' + auth.user.id));
        assert(current.rooms.has('session:' + auth.sessionId));
        assert.equal(current.rooms.has('committee:' + group.id), auth !== c);
        assert.equal(current.data.role, auth.user.role);
    }
    await User.create({ name: 'Inactive', username: 'inactive', role: 'Member',
        password: randomUUID(), active: false, committee: group._id });
    const events = new Map();
    for (const auth of [a, b, c]) {
        events.set(auth, []);
        socket(auth).onAnyOutgoing((name, row) => {
            if (name === 'message:new') events.get(auth).push(row._id.toString());
        });
    }
    const sent = await send(a, 'group-visible', 'compat');
    const id = sent.message._id;
    assert.equal((await send(a, 'group-visible', 'compat', 200)).message._id, id);
    await send(a, 'different', 'compat', 409);
    await mobile.wait(text('group-visible'), 'group event');
    await admin.wait(text('group-visible'), 'own group event');
    assert(!await foreign.evaluate(text('group-visible')));
    assert.equal(sent.message.sender._id, a.user.id);
    assert.equal(sent.message.committee, group.id);
    assert.equal(sent.message.type, 'group');
    assert.deepEqual(events.get(a), [id]);
    assert.deepEqual(events.get(b), [id]);
    assert.deepEqual(events.get(c), []);
    assert.deepEqual((await MessageReceipt.find({ message: id })).map(r => String(r.user)), [member.id]);
    assert.equal(await Notification.countDocuments({ type: 'message' }), 1);
    console.log('PASS MC03 authorized rooms, populated payload, one event per socket and active snapshot');

    await mobile.network(true);
    await until(() => !socket(b));
    await api(b2, 'auth/sessions/' + b.sessionId, undefined, 200, 'DELETE');
    await mobile.network(false);
    await mobile.wait('navigator.onLine && !localStorage.getItem("committee_token") && !document.querySelector(".chat") && location.pathname === "/login"',
        'revoke missed offline');
    assert(!socket(b));
    await api(b, 'messages', undefined, 401);
    await api(b2, 'messages');
    console.log('PASS MC04 provider rejects session revoked during disconnection');
}
