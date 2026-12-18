// Axios selects credentials in an async interceptor. Check the selected header at dispatch.
export function guardedPost(api, token) {
    return (url, payload, { messageCurrent }) => api.post(url, payload, {
        transformRequest: [...api.defaults.transformRequest, function (data, headers) {
            if (!messageCurrent() || headers.get('Authorization') !== 'Bearer ' + token) {
                throw new Error('Message authorization changed');
            }
            return data;
        }]
    });
}

// One connection per operation. A request succeeding does not imply transaction commit.
function open(factory) {
    return new Promise((resolve, reject) => {
        const request = factory.open('committee-message-outbox', 1);
        let blocked = false;
        request.onblocked = () => {
            blocked = true;
            reject(new Error('Storage upgrade blocked'));
        };
        request.onerror = () => reject(request.error);
        request.onupgradeneeded = () => {
            const table = request.result.createObjectStore('pending', {
                keyPath: ['userId', 'committeeId', 'clientMessageId']
            });
            table.createIndex('scope', ['userId', 'committeeId']);
        };
        request.onsuccess = () => {
            if (blocked) request.result.close();
            else resolve(request.result);
        };
    });
}

async function transaction(mode, run) {
    const db = await open(globalThis.indexedDB);
    try {
        return await new Promise((resolve, reject) => {
            const tx = db.transaction('pending', mode);
            tx.onabort = () => reject(tx.error || new Error('Storage aborted'));
            const request = run(tx.objectStore('pending'));
            tx.oncomplete = () => resolve(request.result);
        });
    } finally {
        db.close();
    }
}

export const storage = {
    async change(scope, work) {
        let result;
        await transaction('readwrite', table => {
            const request = table.index('scope').getAll(scope);
            request.onsuccess = () => {
                try {
                    result = work(request.result, row => table.put(row));
                } catch {
                    table.transaction.abort();
                }
            };
            return request;
        });
        return result;
    },
    list: scope => transaction('readonly', table => table.index('scope').getAll(scope)),
    add: row => transaction('readwrite', table => table.add(row)),
    remove: row => transaction('readwrite', table => {
        const key = [row.userId, row.committeeId, row.clientMessageId];
        const request = table.get(key);
        request.onsuccess = () => {
            const saved = request.result;
            if (saved === undefined) return;
            if (valid(saved, row.userId, row.committeeId) && saved.body === row.body &&
                saved.createdAt === row.createdAt) table.delete(key);
            else table.transaction.abort();
        };
        return request;
    })
};

function validRetry(retry) {
    return retry && Object.keys(retry).length === 3 &&
        ['lease', 'wait', 'limit', 'stop'].includes(retry.kind) &&
        Number.isSafeInteger(retry.at) && retry.at >= 0 &&
        Number.isInteger(retry.attempt) && retry.attempt >= 0 && retry.attempt <= 6;
}

function valid(row, userId, committeeId) {
    return row?.userId === userId && row.committeeId === committeeId &&
        row.state === 'pending' &&
        Object.keys(row).length === 6 + Number(Object.hasOwn(row, 'retry')) + Number(Object.hasOwn(row, 'replyTo')) &&
        (!Object.hasOwn(row, 'retry') || validRetry(row.retry)) &&
        (!Object.hasOwn(row, 'replyTo') || (typeof row.replyTo === 'string' && /^[a-f0-9]{24}$/.test(row.replyTo))) &&
        typeof row.clientMessageId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(row.clientMessageId) &&
        typeof row.body === 'string' && row.body.length > 0 && row.body.length <= 2000 &&
        row.body.trim() === row.body && typeof row.createdAt === 'string' &&
        Number.isFinite(Date.parse(row.createdAt)) && new Date(row.createdAt).toISOString() === row.createdAt;
}

// The feed owns this state across page navigation, independently of history cache eviction.
export function createOutbox({ userId, committeeId, current, send, store = storage,
    authorized = current, coordinator, uuid = () => crypto.randomUUID() }) {
    const listeners = new Set();
    let snapshot = { rows: [], busy: false };
    function update(patch) {
        if (!current()) return;
        snapshot = { ...snapshot, ...patch };
        listeners.forEach(notify => notify());
    }
    let tail = Promise.resolve();
    function queue(work) {
        const result = tail.then(() => current() && work());
        tail = result.catch(() => {});
        return result;
    }

    const restored = queue(async () => {
        try {
            const saved = await store.list([userId, committeeId]);
            const rows = saved.filter(row => valid(row, userId, committeeId))
                .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
            update({ rows, warning: rows.length !== saved.length
                ? 'Some pending messages are unreadable and were kept in storage.' : null });
        } catch {
            update({ warning: 'Could not restore pending messages. Check browser storage.' });
        }
    });

    const scope = [userId, committeeId];
    const cleanup = new Map();
    const worker = coordinator?.({
        cleanupPending: () => cleanup.size > 0,
        scope, authorized, send,
        warn: warning => update({ warning }),
        run: work => queue(async () => {
            // A confirmed row whose deletion failed must never re-enter this feed's send queue.
            for (const [id, row] of cleanup) {
                try {
                    await store.remove(row);
                    cleanup.delete(id);
                } catch {
                    break;
                }
            }
            let rows, corrupt;
            const result = await store.change(scope, (saved, put) => {
                rows = saved.filter(row => valid(row, userId, committeeId))
                    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
                corrupt = rows.length !== saved.length;
                rows = rows.filter(row => !cleanup.has(row.clientMessageId));
                return current() && work(rows, put);
            });
            const stopped = rows.some(row => row.retry?.kind === 'stop');
            update({ rows, ...(corrupt || stopped ? { warning: corrupt
                ? 'Some pending records are unreadable.'
                : 'A pending message was rejected. Automatic retry stopped.' } : {}) });
            return result;
        })
    });

    async function submit(body, replyTo) {
        if (!current() || snapshot.busy || !body || body.length > 2000) return false;
        update({ busy: true, error: null });
        try {
            const row = { userId, committeeId, clientMessageId: uuid(), body, ...(replyTo && { replyTo }),
                createdAt: new Date().toISOString(), state: 'pending' };
            if (!valid(row, userId, committeeId)) throw new Error('Invalid submission');
            await queue(async () => {
                await store.add(row);
                update({ rows: [...snapshot.rows, row] });
            });
            if (!current()) return false;
            // Both new and restored rows use the same serialized dispatcher.
            if (worker) {
                update({ busy: false });
                void worker.wake();
            } else {
                void dispatch(row);
            }
            return true;
        } catch {
            update({ busy: false, error: 'Could not save message. Nothing sent. Check browser storage.' });
            return false;
        }
    }

    async function dispatch({ body, clientMessageId, replyTo }) {
        try {
            await send({ body, clientMessageId, ...(replyTo && { replyTo }) });
        } catch {
            // A socket confirmation may already have arrived. Otherwise the row stays pending.
        } finally {
            update({ busy: false });
        }
    }

    // Only accepted cache rows enter this path. Serialize behind initial restore and enqueue.
    function reconcile(messages) {
        const own = messages.filter(m => m.sender?._id === userId &&
            m.committee === committeeId && m.type === 'group' && m.clientMessageId);
        if (!own.length) return;
        return queue(async () => {
            const confirmed = new Map(own.map(m => [m.clientMessageId, m]));
            for (const row of snapshot.rows) {
                const match = confirmed.get(row.clientMessageId);
                if (!current() || match?.body !== row.body || match.replyTo !== row.replyTo) continue;
                update({ rows: snapshot.rows.filter(item => item !== row) });
                try {
                    await store.remove(row);
                } catch {
                    cleanup.set(row.clientMessageId, row);
                    update({ warning: 'Confirmed message may reappear as pending. Storage cleanup failed.' });
                    void worker?.wake();
                }
            }
        });
    }

    return {
        restored, submit, reconcile, wake: worker?.wake, pause: worker?.cancel,
        subscribe(notify) {
            listeners.add(notify);
            return () => listeners.delete(notify);
        },
        snapshot: () => snapshot,
        dispose() {
            worker?.dispose();
            cleanup.clear();
            snapshot = { rows: [], busy: false };
            listeners.forEach(notify => notify());
            listeners.clear();
        }
    };
}
