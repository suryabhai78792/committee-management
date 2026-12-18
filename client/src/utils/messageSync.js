const id = value => typeof value === 'string' && /^[a-f0-9]{24}$/.test(value);
const cursor = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,8192}$/.test(value);
const scoped = (page, key) => page?.userId === key[1] && page.committeeId === key[4];

export function validatePage(page, key, older = false) {
    if (!scoped(page, key) || !Array.isArray(page.messages) || page.messages.length > 100 ||
        !Array.isArray(page.statuses) || page.statuses.length > 100 ||
        !Number.isSafeInteger(page.unreadMessages) || page.unreadMessages < 0 ||
        typeof page.more !== 'boolean' || typeof page.incomplete !== 'boolean' ||
        typeof page.fallback !== 'boolean' || (older ? page.older !== true : !cursor(page.cursor))) return false;
    const statuses = new Map();
    for (const s of page.statuses) {
        if (!id(s?.messageId) || statuses.has(s.messageId) ||
            !['Sent', 'Delivered', 'Read'].includes(s.status)) return false;
        statuses.set(s.messageId, s.status);
    }
    const seen = new Set();
    for (const row of page.messages) {
        if (!id(row?._id) || seen.has(row._id) || row.committee !== key[4] ||
            row.type !== 'group' || (row.sender?._id === key[1]) !== statuses.has(row._id)) return false;
        seen.add(row._id);
    }
    return true;
}

// No checkpoint is shared across bindings or persisted apart from its in-memory cache.
export function createRecovery({ api, key, read, write, merge, patch, outbox, receipts }) {
    let checkpoint = null, evidenceMissing = false;
    const request = (body, valid) => api.sync('/messages/sync', { committeeId: key[4], ...body },
        { messageCurrent: valid });

    async function reconcile(page, valid, older) {
        const before = read();
        const merged = merge(older ? [] : before.messages, page.messages, key[4], true);
        if (merged.conflict) throw new Error('Recovery conflict');
        const messages = patch(merged.messages, page.statuses, key[1], key[4]);
        const changes = older ? { older: messages, hasOlder: page.more } : { messages };
        if (!older && before.older) {
            const updated = merge(before.older, page.messages, key[4], true, true);
            if (updated.conflict) throw new Error('Earlier message conflict');
            changes.older = patch(updated.messages, page.statuses, key[1], key[4]);
        }
        write(changes);
        // Even rows outside the newest 500 must reach the Outbox and receipt pipeline.
        await outbox?.reconcile(page.messages);
        if (!valid()) return;
        receipts?.received(page.messages.filter(row => row.sender?._id !== key[1]));
    }

    return {
        hasCursor: () => !!checkpoint,
        async anchor(valid) {
            const { data } = await request({ anchor: true }, valid);
            if (!valid()) return;
            if (!scoped(data, key) || !cursor(data.cursor)) throw new Error('Invalid feed boundary');
            checkpoint = data.cursor;
        },
        initial(data) {
            if (!scoped(data, key)) throw new Error('Wrong history scope');
            return cursor(data.cursor) ? data.cursor : null;
        },
        reset(value = null) {
            checkpoint = value;
            evidenceMissing = false;
        },
        async catchUp(valid) {
            write({ stale: true, syncing: true, syncError: false });
            const visited = new Set();
            let fallbackAfter, fallbackEnded = false;
            while (valid()) {
                const revision = receipts?.revision();
                const { data } = await request({ cursor: checkpoint, begin: !visited.size }, valid);
                if (!valid()) return;
                if (!validatePage(data, key) || data.cursor === checkpoint || visited.has(data.cursor)) {
                    throw new Error('Invalid recovery page');
                }
                // A rotated server key may restart a snapshot. Never spin on its first page.
                if (data.fallback) {
                    if (fallbackEnded || !data.more) throw new Error('Invalid snapshot progression');
                    for (const message of data.messages) {
                        if (fallbackAfter && message._id <= fallbackAfter) throw new Error('Repeated snapshot');
                        fallbackAfter = message._id;
                    }
                    if (!data.messages.length) fallbackEnded = true;
                } else if (fallbackAfter) fallbackEnded = true;
                visited.add(data.cursor);
                await reconcile(data, valid, false);
                if (!valid()) return;
                evidenceMissing ||= data.incomplete;
                if (!data.more) receipts?.recovered(data.unreadMessages, revision);
                checkpoint = data.cursor;
                if (!data.more) {
                    write({ syncing: false, stale: false, syncError: false, evidenceMissing });
                    return;
                }
            }
        },
        async earlier(valid) {
            const state = read();
            const row = (state.older || state.messages)[0];
            if (!row) return;
            const before = { id: row._id, createdAt: row.createdAt };
            const { data } = await request({ before }, valid);
            if (!valid()) return;
            if (!validatePage(data, key, true) || data.messages.some(m =>
                m.createdAt > row.createdAt || (m.createdAt === row.createdAt && m._id >= row._id))) {
                throw new Error('Invalid earlier page');
            }
            if (data.incomplete) write({ evidenceMissing: true });
            if (data.messages.length) await reconcile(data, valid, true);
            else write({ hasOlder: false });
        }
    };
}

export function recoverySignals(wake, win = globalThis.window, doc = globalThis.document) {
    let hidden = doc?.visibilityState === 'hidden';
    function visibility() {
        const wasHidden = hidden;
        hidden = doc.visibilityState === 'hidden';
        if (wasHidden && !hidden) wake();
    }
    win?.addEventListener('online', wake);
    doc?.addEventListener('visibilitychange', visibility);
    return () => {
        win?.removeEventListener('online', wake);
        doc?.removeEventListener('visibilitychange', visibility);
    };
}
