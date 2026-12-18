import { createHash } from 'node:crypto';
import { Message } from '../models/index.js';

export const digest = body => createHash('sha256').update(body).digest('hex');
export const messageId = id => typeof id === 'string' && /^[a-f0-9]{24}$/.test(id);

// Store only a reference. Resolve at most one level, within the authenticated group.
export async function withQuotes(rows, committee) {
    const ids = rows.filter(row => row.replyTo && !row.deletedAt).map(row => row.replyTo);
    if (!ids.length) return rows;
    const targets = await Message.find({ _id: { $in: ids }, committee, type: 'group' })
        .select('sender body revision deletedAt').populate('sender', 'name').lean();
    const byId = new Map(targets.map(row => [String(row._id), {
        name: row.sender?.name || 'Unknown sender', body: row.deletedAt ? 'Message deleted' : row.body.slice(0, 160),
        revision: row.revision || 0
    }]));
    return rows.map(row => row.replyTo && !row.deletedAt ?
        { ...(row.toObject ? row.toObject() : row), quote: byId.get(String(row.replyTo)) || null } : row);
}

export function actionHandler(resolveCommittee, broadcast) {
    return async function changeMessages(req, res) {
        const { action, items, committeeId, body } = req.body || {};
        const committee = await resolveCommittee(req.user);
        if (!committee || String(committee._id) !== committeeId) {
            return res.status(403).json({ message: 'Committee access unavailable' });
        }
        if (!['edit', 'delete'].includes(action) || !Array.isArray(items) || !items.length ||
            items.length > 100 || items.some(i => !messageId(i?.id) || !Number.isSafeInteger(i.revision) || i.revision < 0) ||
            new Set(items.map(i => i.id)).size !== items.length ||
            (action === 'edit' && (items.length !== 1 || typeof body !== 'string' || !body.trim() || body.trim().length > 2000))) {
            return res.status(400).json({ message: 'Invalid message action' });
        }
        const scope = { committee: committee._id, type: 'group', sender: req.user._id, deletedAt: null };
        const ids = items.map(i => i.id);
        const result = await Message.db.transaction(async session => {
            const authorized = await resolveCommittee(req.user, session);
            if (String(authorized?._id) !== committeeId) return { status: 403 };
            const rows = await Message.find({ ...scope, _id: { $in: ids } }).session(session);
            if (rows.length !== ids.length) return { status: 404 };
            const versions = new Map(items.map(i => [i.id, i.revision]));
            if (rows.some(row => (row.revision || 0) !== versions.get(row.id))) return { status: 409 };
            const now = new Date();
            await Message.bulkWrite(rows.map(row => {
                const fields = action === 'edit' ? { body: body.trim(), editedAt: now } :
                    { body: 'Message deleted', deletedAt: now };
                if (!row.revision && row.clientMessageId) fields.submissionDigest = digest(row.body);
                return { updateOne: { filter: { ...scope, _id: row._id },
                    update: { $set: fields, $inc: { revision: 1 } } } };
            }), { session });
            const messages = await Message.find({ _id: { $in: ids }, committee: committee._id })
                .session(session).populate('sender', 'name role').lean();
            return { messages };
        });
        if (result.status) return res.status(result.status).json({ message: 'Message unavailable or changed' });
        const messages = await withQuotes(result.messages, committee._id);
        await broadcast(req.app.get('io'), committee, 'message:changed', messages);
        return res.json({ messages });
    };
}
