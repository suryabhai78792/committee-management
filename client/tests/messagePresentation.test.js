import test from 'node:test';
import assert from 'node:assert/strict';
import { permissions, recipientGroups, sections } from '../src/utils/messagePresentation.js';
import { mergeRows } from '../src/utils/messageCache.js';
import { patchStatuses, receiptStatus } from '../src/utils/messageReceipts.js';

const committee = 'a'.repeat(24), user = 'b'.repeat(24);
const createdAt = '2026-01-01T00:00:00.000Z';
const first = { committee, _id: 'c'.repeat(24), sender: { _id: user, name: 'Test', role: 'Member' },
    createdAt, updatedAt: createdAt, type: 'group', body: 'before' };
const edit = { ...first, revision: 1, editedAt: createdAt, body: 'after' };
const removed = { ...edit, revision: 2, deletedAt: createdAt, body: 'Message deleted' };
const reply = { ...first, _id: 'd'.repeat(24), replyTo: first._id, body: 'response',
    quote: { revision: 0, name: 'Test', body: first.body } };

test('MUI07 same-time revisions win over old history and preserve read evidence', () => {
    const read = patchStatuses([first], [{ messageId: first._id, status: 'Read' }], user, committee);
    const updated = mergeRows(read, [edit, first], committee).messages;
    assert.equal(updated[0].body, 'after');
    assert.equal(receiptStatus(updated[0]), 'Read');
    assert.equal(mergeRows(updated, [removed, edit, first], committee).messages[0].body, 'Message deleted');
});
test('MUI07 earlier-page quotes update without adding unrelated rows or retaining deleted text', () => {
    const prior = mergeRows([reply], [edit], committee, true, true).messages;
    assert.equal(prior.length, 1);
    assert.equal(prior[0].quote.body, 'after');
    const next = mergeRows(prior, [removed], committee, true, true).messages;
    assert.equal(next[0].quote.body, 'Message deleted');
    assert.equal(mergeRows(next, [reply], committee).messages, next);
    assert.equal(mergeRows(next, [{ ...edit, committee: user }], committee).messages, next);
});
test('MUI06 action eligibility excludes mixed, local and deleted rows', () => {
    const mine = { mine: true };
    assert.deepEqual(permissions([mine, {}]), { info: false, edit: false, reply: false, remove: false });
    assert(permissions([mine, mine]).remove);
    assert(permissions([{}]).reply);
    for (const state of [{ local: true }, { deletedAt: createdAt }]) {
        assert.deepEqual(permissions([{ ...mine, ...state }]), { info: true, edit: false, reply: false, remove: false });
    }
});
test('MUI10 disjoint receipt stages, no invented local recipient states', () => {
    const users = [{ userId: 's' }, { userId: 'd', deliveredAt: createdAt },
        { userId: 'r', deliveredAt: createdAt, readAt: createdAt }];
    const result = recipientGroups(users);
    assert.deepEqual(Object.keys(result), sections);
    assert.deepEqual(result, { Pending: [], Sent: [users[0]], Delivered: [users[1]], Read: [users[2]], Failed: [] });
});
