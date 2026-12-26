import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { Committee, User, Session, Message, MessageReceipt } from '../models/index.js';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { sendMessage } from '../controllers/appController.js';

test('IN02 concurrent retries reconcile a simulated duplicate key without second emit', async t => {
    const user = { role: 'Member', _id: 'a'.repeat(24), committee: 'b'.repeat(24) };
    const group = { _id: user.committee, admin: 'c'.repeat(24) };
    const mock = (model, method, fn) => t.mock.method(model, method, fn);
    const both = Promise.withResolvers(), committed = Promise.withResolvers();
    let starts = 0, inserts = 0, writes = 0, emits = 0, ended = 0;
    let saved;
    mock(Committee, 'findById', () => group);
    mock(User, 'find', () => ({ select: () => ({ session: () => [{ _id: group.admin }] }) }));
    mock(mongoose, 'startSession', () => ({
        async withTransaction(work) { await work(); committed.resolve(saved); },
        endSession() { ended++; }
    }));
    mock(Message, 'findOne', filter => {
        assert.deepEqual(filter, { sender: user._id, type: 'group', committee: user.committee,
            clientMessageId: 'retry' });
        if (saved) return committed.promise;
        return { async session() {
            if (++starts === 2) both.resolve();
            await both.promise;
            return null;
        } };
    });
    mock(Message, 'create', async ([data]) => {
        if (++inserts === 2) {
            await committed.promise;
            throw Object.assign(Error('fixture collision'), { code: 11000 });
        }
        saved = { ...data, _id: 'd'.repeat(24), populate() { return this; } };
        return [saved];
    });
    mock(MessageReceipt, 'insertMany', items => { writes += items.length; });
    process.env.JWT_SECRET = randomUUID();
    t.after(() => { delete process.env.JWT_SECRET; });
    const token = jwt.sign({ id: user._id, role: user.role, sid: 'one', gen: 0 }, process.env.JWT_SECRET, {expiresIn:60});
    mock(User, 'findById', () => ({ ...user, active: true }));
    mock(Session, 'findOne', () => ({
        sessionId:'one',
        generation:0,
        rotation:0,
        pinSet:true,
        enroll:false,
        locked:false,
        revokedAt:null,
        expiresAt:new Date(Date.now()+60000),
        activeUntil:new Date(Date.now()+60000),
        absoluteUntil:new Date(Date.now()+60000)
    }));
    const socket = {
        connected: true, handshake: { auth: { token } },
        data: { ready: true, committeeId:user.committee, userId: user._id, role: user.role, sessionId: 'one' },
        disconnect() { this.connected=false; },
        emit(name) { assert.equal(name, 'message:new'); emits++; }
    };
    const io = { of: () => ({
        adapter: { rooms: new Map([['committee:' + user.committee, new Set(['fixture'])]]) },
        sockets: new Map([['fixture', socket]])
    }) };
    const post = () => sendMessage({ user, body: { body: 'hello', clientMessageId: 'retry' },
        app: { get: () => io } }, {
        status(code) { this.code = code; return this; },
        json({ message }) { assert.equal(message._id, saved._id); return this.code; }
    });
    assert.deepEqual((await Promise.all([post(), post()])).sort(), [200, 201]);
    assert.deepEqual({ starts, inserts, writes, emits, ended },
        { starts: 2, inserts: 2, writes: 1, emits: 1, ended: 2 });
});
