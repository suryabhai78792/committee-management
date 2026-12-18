import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeRows } from '../src/utils/messageCache.js';

const user = { id: 'a'.repeat(24), role: 'Member', committee: 'b'.repeat(24) };
const info = { userId: user.id, role: user.role, committeeId: user.committee };
const row = (n = 1) => ({
    _id: String(n).padStart(24, '0'), committee: user.committee, type: 'group',
    sender: { _id: user.id, name: 'Test', role: user.role }, body: 'hello',
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z'
});

const merge = (existing, ...input) => mergeRows(existing, input, user.committee);

test('MSG-005 499/500/501 tied timestamps and missing client IDs', () => {
    for (const n of [499, 500, 501]) {
        const rows = Array.from({ length: n }, (_, i) => row(n - i));
        assert.deepEqual(merge([], ...rows, rows[0]).messages, rows.reverse().slice(-500));
    }
});

test('MSG-004/005 unchanged references and sender isolation', () => {
    const a = { ...row(2), clientMessageId: 'x' };
    const b = { ...row(1), clientMessageId: 'x' };
    assert.equal(merge([a], b).conflict, true);
    b.sender._id = 'c'.repeat(24);
    const { messages } = merge([a], b);
    assert.equal(messages[1], a);
    assert.equal(merge(messages, { ...a }).messages, messages);
});

test('MSG-007 version order and identity conflicts', () => {
    const old = row();
    const next = { ...old, body: 'new', updatedAt: '2026-02-01T00:00:00.000Z' };
    assert.equal(merge([old], next).messages[0], next);
    assert.equal(merge([next], old).messages[0], next);
    for (const patch of [{ body: 'other' }, { body: 'other', updatedAt: undefined },
        { sender: { ...next.sender, _id: 'd'.repeat(24) } }, { clientMessageId: 'other' }]) {
        const result = merge([next], { ...next, ...patch });
        assert.equal(result.conflict, true);
        assert.equal(result.messages[0], next);
    }
});

test('MSG-008 live validation and historical unknown sender', () => {
    for (const patch of [{ sender: null }, { _id: 'bad' }, { committee: 'd'.repeat(24) },
        { type: 'private' }, { body: '' }, { body: 'x'.repeat(2001) }, { createdAt: 'bad' },
        { clientMessageId: ' ' }, { clientMessageId: 'x'.repeat(129) }]) {
        assert.deepEqual(merge([], { ...row(), ...patch }).messages, []);
    }
    for (const length of [1, 2000]) {
        assert.equal(merge([], { ...row(), body: 'x'.repeat(length), clientMessageId: 'x'.repeat(128) }).messages.length, 1);
    }
    const historical = { ...row(), sender: null };
    assert.deepEqual(mergeRows([], [historical], user.committee, true).messages, [historical]);
});
