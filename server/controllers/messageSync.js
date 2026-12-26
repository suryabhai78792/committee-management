import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { aggregate } from './messageReceipts.js';
import { withQuotes } from './messageActions.js';

const { BSON } = mongoose.mongo;
const secret = randomBytes(32);
const limit = 100;
const hex = /^[a-f0-9]{24}$/;

// A process restart or a different session fails closed into a fresh snapshot.
// BSON preserves the exact resume token, including transaction operation ordering.
export function seal(scope, state) {
    const nonce = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', secret, nonce);
    cipher.setAAD(Buffer.from(JSON.stringify(scope)));
    const bytes = cipher.update(BSON.serialize(state));
    return Buffer.concat([nonce, bytes, cipher.final(), cipher.getAuthTag()]).toString('base64url');
}

export function unseal(scope, token) {
    if (typeof token !== 'string' || token.length > 8192) return null;
    try {
        const bytes = Buffer.from(token, 'base64url');
        if (bytes.toString('base64url') !== token) return null;
        const cipher = createDecipheriv('aes-256-gcm', secret, bytes.subarray(0, 12));
        cipher.setAAD(Buffer.from(JSON.stringify(scope)));
        cipher.setAuthTag(bytes.subarray(-16));
        return BSON.deserialize(Buffer.concat([cipher.update(bytes.subarray(12, -16)), cipher.final()]));
    } catch {
        return null;
    }
}

const binding = (req, cid) => [String(req.user._id), req.user.role, req.session.sessionId, String(cid)];

export function mongoSource(Message, MessageReceipt) {
    const messages = Message.collection.name;
    const receipts = MessageReceipt.collection.name;
    return {
        async watermark() {
            const result = await Message.db.db.command({
                find: messages, filter: { _id: null }, limit: 1, singleBatch: true,
                readConcern: { level: 'majority' }
            });
            if (!result.operationTime) throw new Error('No operation boundary');
            return result.operationTime;
        },
        watch(committee, position) {
            return Message.db.db.watch([
                { $match: { $or: [
                    { 'ns.coll': messages, operationType: { $in: ['insert', 'replace', 'update'] },
                        'fullDocument.committee': committee, 'fullDocument.type': 'group' },
                    { 'ns.coll': receipts, operationType: { $in: ['update', 'replace'] },
                        'fullDocument.committee': committee },
                    { 'ns.coll': { $in: [messages, receipts] },
                        operationType: { $in: ['drop', 'rename', 'delete'] } },
                    { operationType: { $in: ['invalidate', 'dropDatabase'] } }
                ] } },
                { $project: { _id: 1, clusterTime: 1, operationType: 1, ns: 1,
                    'fullDocument._id': 1, 'fullDocument.message': 1 } }
            ], { ...position, fullDocument: 'updateLookup', batchSize: limit, maxAwaitTimeMS: 150 });
        },
        async snapshot(committee, after, last) {
            const base = { committee, type: 'group' };
            if (!last) {
                const top = await Message.findOne(base).sort({ _id: -1 }).select('_id').readConcern('majority').lean();
                if (!top) return { ids: [] };
                last = String(top._id);
            }
            const rows = await Message.find({ ...base, _id: { $lte: last, ...(after ? { $gt: after } : {}) } })
                .select('_id').sort({ _id: 1 }).limit(limit + 1).readConcern('majority').lean();
            return { ids: rows.slice(0, limit).map(m => String(m._id)), last, more: rows.length > limit };
        },
        receipts
    };
}

export async function changePage(source, committee, cursor) {
    if (!cursor || cursor.snapshot) {
        const start = cursor?.start || await source.watermark();
        const { ids, last, more } = await source.snapshot(committee, cursor?.after, cursor?.last);
        const next = more ? { snapshot: true, start, last, after: ids.at(-1) }
            : { position: { startAtOperationTime: start }, replay: true };
        return { ids, changed: [], next, more: true, fallback: true };
    }

    const end = cursor.end || await source.watermark();
    const stream = source.watch(committee, cursor.position);
    const ids = new Set(), changed = new Set();
    let position = cursor.position;
    try {
        for (let i = 0; i < limit; i++) {
            const event = await stream.tryNext();
            if (!event) {
                if (!stream.resumeToken || stream.closed) throw new Error('Missing stream boundary');
                return { ids: [...ids], changed: [...changed], more: false,
                    next: { position: { resumeAfter: stream.resumeToken } } };
            }
            if (event.clusterTime.compare(end) > 0) {
                // Leave the first event beyond this pass for the next recovery.
                return { ids: [...ids], changed: [...changed], more: false, next: { position } };
            }
            if (!event.fullDocument || !event._id) throw new Error('History unavailable');
            const isReceipt = event.ns.coll === source.receipts;
            const id = String(isReceipt ? event.fullDocument.message : event.fullDocument._id);
            if (!hex.test(id)) throw new Error('Invalid change');
            (isReceipt ? changed : ids).add(id);
            position = { resumeAfter: event._id };
        }
        return { ids: [...ids], changed: [...changed], more: true,
            next: { position, end, replay: !!cursor.replay } };
    } finally {
        await stream.close();
    }
}

export function createMessageSync({ Message, MessageReceipt, getMessagingCommittee,
    source = mongoSource(Message, MessageReceipt) }) {
    async function baseline(req, committee) {
        try {
            const startAtOperationTime = await source.watermark();
            return seal(binding(req, committee), { position: { startAtOperationTime } });
        } catch {
            return null;
        }
    }

    async function sync(req, res) {
        const committee = await getMessagingCommittee(req.user);
        const cid = committee?._id;
        const uid = req.user._id;
        if (!cid || !req.user.active || !req.session?.sessionId || req.session.revokedAt ||
            !(req.session.expiresAt > new Date()) || String(req.session.user) !== String(req.accountId??uid) ||
            req.body?.committeeId !== String(cid) || req.auth?.sid !== req.session.sessionId ||
            req.auth?.role !== req.user.role || String(req.auth?.id) !== String(req.accountId??uid)) {
            return res.status(403).json({ message: 'Committee access unavailable' });
        }
        if (req.body.anchor === true) {
            const cursor = await baseline(req, cid);
            if (!cursor) return res.status(503).json({ message: 'Recovery boundary unavailable' });
            return res.json({ userId: String(uid), committeeId: String(cid), cursor });
        }
        const scope = binding(req, cid);
        const cursor = unseal(scope, req.body.cursor);
        // A resumed traversal may have missed a second disconnect beyond its old fence.
        if (cursor && req.body.begin === true) delete cursor.end;
        try {
            let page;
            const before = req.body.before;
            if (before !== undefined) {
                const date = new Date(before?.createdAt);
                if (typeof before?.id !== 'string' || !hex.test(before.id) ||
                    !Number.isFinite(date.getTime()) || date.toISOString() !== before.createdAt) {
                    return res.status(400).json({ message: 'Invalid history boundary' });
                }
                const older = await Message.find({ committee: cid, type: 'group', $or: [
                    { createdAt: { $lt: date } }, { createdAt: date, _id: { $lt: before.id } }
                ] }).select('_id').sort({ createdAt: -1, _id: -1 }).limit(limit + 1)
                    .readConcern('majority').lean();
                page = { ids: older.slice(0, limit).map(m => String(m._id)).reverse(),
                    changed: [], more: older.length > limit };
            } else {
                try {
                    page = await changePage(source, cid, cursor);
                } catch (error) {
                    if (!cursor?.position || ![260, 280, 286].includes(error.code)) throw error;
                    if (cursor.replay && !req.body.begin) throw error;
                    page = await changePage(source, cid, null);
                }
            }
            const keys = [...new Set([...page.ids, ...page.changed])];
            const found = keys.length ? await Message.find({
                committee: cid, type: 'group', _id: { $in: keys }
            }).readConcern('majority').populate('sender', 'name role').lean() : [];
            if (found.length !== keys.length) throw new Error('Incomplete history');
            const indexed = new Map(found.map(row => [String(row._id), row]));
            const messages = await withQuotes(page.ids.map(id => indexed.get(id)), cid);
            const own = found.filter(m => String(m.sender?._id) === String(uid));
            const groups = new Map(own.map(m => [String(m._id), []]));
            if (own.length) {
                const rows = await MessageReceipt.find({
                    committee: cid, message: { $in: [...groups.keys()] }
                }).select('message user deliveredAt readAt').readConcern('majority').lean();
                for (const row of rows) groups.get(String(row.message))?.push(row);
            }
            let incomplete = false;
            const statuses = [...groups].map(([messageId, rows]) => {
                if (!rows.length || new Set(rows.map(r => String(r.user))).size !== rows.length ||
                    rows.some(r => !hex.test(String(r.user)) || String(r.user) === String(uid) ||
                        (r.readAt && (!r.deliveredAt || r.readAt < r.deliveredAt)))) incomplete = true;
                return { messageId, status: aggregate(rows, uid) };
            });
            const unreadMessages = await MessageReceipt.countDocuments({
                committee: cid, user: uid, readAt: null
            }).readConcern('majority');
            return res.json({ userId: String(uid), committeeId: String(cid), messages, statuses,
                unreadMessages, incomplete, fallback: !!page.fallback, more: page.more,
                ...(before ? { older: true } : { cursor: seal(scope, page.next) }) });
        } catch {
            return res.status(503).json({ message: 'Recovery evidence unavailable' });
        }
    }
    return { baseline, sync };
}
