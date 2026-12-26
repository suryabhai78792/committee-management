const id = value => typeof value === 'string' && /^[a-f0-9]{24}$/.test(value);
const same = (a, b) => String(a) === String(b);
const timestamp = value => value instanceof Date && Number.isFinite(value.getTime());

export function aggregate(rows, sender) {
    const users = new Set();
    let delivered = true, read = true;
    for (const row of rows) {
        const user = String(row.user);
        if (!id(user) || same(user, sender) || users.has(user)) return 'Sent';
        users.add(user);
        delivered &&= timestamp(row.deliveredAt);
        read &&= timestamp(row.readAt) && row.readAt >= row.deliveredAt;
    }
    if (!users.size || !delivered) return 'Sent';
    return read ? 'Read' : 'Delivered';
}

// The null predicate and pipeline execute together for each document. No upsert.
export function firstAck(committee, user, ids, read) {
    const field = read ? 'readAt' : 'deliveredAt';
    return {
        filter: { committee, user, message: { $in: ids }, [field]: null },
        update: [{ $set: {
            deliveredAt: { $ifNull: ['$deliveredAt', '$$NOW'] },
            ...(read ? { readAt: '$$NOW' } : {}),
            updatedAt: '$$NOW'
        } }]
    };
}

export function createReceiptHandlers({ Message, MessageReceipt, User, getMessagingCommittee, verifySessionToken }) {
    async function scope(req) {
        const { user, session, auth } = req;
        if (!user?.active || !session || session.revokedAt || !(session.expiresAt > new Date()) ||
            !same(session.user, req.accountId??user._id) || auth?.sid !== session.sessionId ||
            !same(auth?.id, req.accountId??user._id) || auth?.role !== user.role ||
            !id(req.body?.committeeId)) return null;
        const committee = await getMessagingCommittee(user);
        if (!committee || !same(committee._id, req.body.committeeId)) return null;
        const member = user.role === 'Member' && same(user.committee, committee._id);
        const admin = user.role === 'Admin' && same(user._id, committee.admin);
        return member || admin ? committee : null;
    }

    // Rooms alone can outlive membership. Send invalidations only, never names or dates.
    async function notify(io, userId, committeeId, event, messageIds) {
        if (!io) return;
        const ns = io.of('/');
        const sockets = ns.adapter.rooms.get('committee:' + committeeId + ':user:' + userId) || [];
        await Promise.all([...sockets].map(async key => {
            const socket = ns.sockets.get(key);
            if (!socket?.data.ready || socket.data.userId !== userId ||
                socket.data.committeeId !== committeeId) return;
            try {
                const { user, session } = await verifySessionToken(socket.handshake.auth?.token,committeeId);
                if (!same(user._id, userId) || session.sessionId !== socket.data.sessionId ||
                    user.role !== socket.data.role) return;
                const committee = await getMessagingCommittee(user, committeeId);
                if (socket.connected && socket.data.ready && same(committee?._id, committeeId)) {
                    socket.emit(event, { userId, committeeId, messageIds });
                }
            } catch {
                // No event when authority cannot be verified. Refresh on next verified ready.
            }
        }));
    }

    async function receipts(req, res) {
        const committee = await scope(req);
        if (!committee) return res.status(403).json({ message: 'Committee access unavailable' });
        const { read = [], delivered = [], summary = [] } = req.body;
        if (![read, delivered, summary].every(list => Array.isArray(list) &&
            list.length <= 500 && list.every(id))) {
            return res.status(400).json({ message: 'Invalid receipt batch' });
        }
        const user = req.user._id;
        const base = { committee: committee._id, type: 'group' };
        const wanted = [...new Set([...read, ...delivered, ...summary])];
        const messages = wanted.length ? await Message.find({
            ...base, _id: { $in: wanted }
        }).select('_id sender').lean() : [];
        const own = new Set(summary);
        const outgoing = [];
        const incoming = new Map();
        for (const m of messages) {
            if (!same(m.sender, user)) incoming.set(String(m._id), String(m.sender));
            else if (own.has(String(m._id))) outgoing.push(String(m._id));
        }

        const readIds = new Set(read);
        const io = req.app.get('io');
        const cid = String(committee._id);
        async function acknowledge(ids, isRead) {
            const candidates = ids.filter(key => incoming.has(key));
            if (!candidates.length) return;
            const { filter, update } = firstAck(committee._id, user, candidates, isRead);
            const pending = await MessageReceipt.find(filter).select('message').lean();
            if (!pending.length) return;
            filter.message.$in = pending.map(r => r.message);
            const result = await MessageReceipt.updateMany(filter, update, { timestamps: false });
            if (!result.modifiedCount) return;
            const bySender = new Map();
            for (const { message } of pending) {
                const sender = incoming.get(String(message));
                if (!bySender.has(sender)) bySender.set(sender, []);
                bySender.get(sender).push(String(message));
            }
            for (const [sender, keys] of bySender) {
                await notify(io, sender, cid, isRead ? 'message:read' : 'message:delivered', keys);
            }
            if (isRead) await notify(io, String(user), cid, 'message:unread', []);
        }
        await acknowledge([...readIds], true);
        await acknowledge(delivered.filter(key => !readIds.has(key)), false);

        const groups = new Map(outgoing.map(key => [key, []]));
        if (outgoing.length) {
            const rows = await MessageReceipt.find({
                committee: committee._id, message: { $in: outgoing }
            }).select('message user deliveredAt readAt').lean();
            for (const row of rows) groups.get(String(row.message))?.push(row);
        }
        const unreadMessages = await MessageReceipt.countDocuments({
            committee: committee._id, user, readAt: null
        });
        return res.json({ userId: String(user), committeeId: cid, unreadMessages,
            statuses: [...groups].map(([messageId, rows]) => ({
                messageId, status: aggregate(rows, user)
            })) });
    }

    async function info(req, res) {
        const committee = await scope(req);
        if (!committee) return res.status(403).json({ message: 'Committee access unavailable' });
        const messageId = req.params.id;
        const message = id(messageId) && await Message.findOne({
            _id: messageId, committee: committee._id, type: 'group', sender: req.user._id
        }).select('_id').lean();
        if (!message) return res.status(404).json({ message: 'Message unavailable' });
        const rows = await MessageReceipt.find({
            committee: committee._id, message: messageId, user: { $ne: req.user._id }
        }).select('user deliveredAt readAt').lean();
        const users = rows.length ? await User.find({
            _id: { $in: rows.map(row => row.user) },
            $or: [{ _id: committee.admin, role: 'Admin' }, { committee: committee._id, role: 'Member' }]
        }).select('_id name').lean() : [];
        const names = new Map(users.map(u => [String(u._id), u.name]));
        return res.json({ userId: String(req.user._id), committeeId: String(committee._id), messageId,
            recipients: rows.map(row => ({
                userId: String(row.user), name: names.get(String(row.user)) || null,
                deliveredAt: row.deliveredAt || null, readAt: row.readAt || null
            })) });
    }

    return { receipts, info };
}
