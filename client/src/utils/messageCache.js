import { createRecovery, recoverySignals } from './messageSync.js';
import { keepStatus, patchStatuses } from './messageReceipts.js';

const id = value => typeof value === 'string' && /^[a-f0-9]{24}$/.test(value);
const role = value => value === 'Admin' || value === 'Member';
const time = value => typeof value === 'string' && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString() === value;
const empty = { messages: [], initialized: false };

function valid(row, committee, history) {
    const sender = row?.sender;
    const clientId = row?.clientMessageId;
    return id(row?._id) && row.committee === committee && row.type === 'group'
        && typeof row.body === 'string' && row.body.trim() && row.body.length <= 2000
        && time(row.createdAt)
        && (row.revision === undefined || (Number.isSafeInteger(row.revision) && row.revision > 0))
        && (!row.deletedAt || (time(row.deletedAt) && row.body === 'Message deleted'))
        && (!row.editedAt || time(row.editedAt))
        && (row.replyTo === undefined || id(row.replyTo))
        && (!row.quote || (id(row.replyTo) && typeof row.quote.body === 'string' &&
            typeof row.quote.name === 'string' && Number.isSafeInteger(row.quote.revision)))
        && (row.updatedAt === undefined || (time(row.updatedAt) && row.updatedAt >= row.createdAt))
        && (clientId === undefined || (typeof clientId === 'string' && clientId.trim()
            && clientId.trim() === clientId && clientId.length <= 128))
        && ((history && sender == null) || (id(sender?._id) && role(sender.role)
            && typeof sender.name === 'string' && sender.name.trim()));
}

const association = m => m.sender && m.clientMessageId
    ? m.sender._id + ':' + m.clientMessageId : null;

export function mergeRows(previous, input, committee, history = false, existingOnly = false) {
    const rows = new Map(previous.map(m => [m._id, m]));
    const clients = new Map(previous.map(m => [association(m), m._id]));
    let conflict = false;
    for (const m of input) {
        if (!valid(m, committee, history)) {
            conflict = true;
            continue;
        }
        const old = rows.get(m._id);
        const key = association(m);
        if ((key && clients.has(key) && clients.get(key) !== m._id) ||
            (old && (old.sender?._id !== m.sender?._id || old.createdAt !== m.createdAt ||
                old.clientMessageId !== m.clientMessageId))) {
            conflict = true;
            continue;
        }
        if (old && (old.revision || 0) > (m.revision || 0)) continue;
        if (old && (old.revision || 0) === (m.revision || 0)) {
            if ((old.quote?.revision ?? -1) < (m.quote?.revision ?? -1)) {
                rows.set(old._id, { ...old, quote: m.quote });
            }
            const same = old.body === m.body && old.sender?.name === m.sender?.name
                && old.sender?.role === m.sender?.role;
            if (!old.updatedAt || !m.updatedAt || old.updatedAt === m.updatedAt) {
                if (!same) conflict = true;
                continue;
            }
            if (old.updatedAt > m.updatedAt) continue;
        }
        rows.set(m._id, keepStatus(old, m));
        if (key) clients.set(key, m._id);
    }
    // An edit may target a quoted message outside this page. Never resurrect an older preview.
    for (const row of rows.values()) {
        const target = rows.get(row.replyTo);
        if (target && !row.deletedAt && (target.revision || 0) > (row.quote?.revision ?? -1)) {
            rows.set(row._id, { ...row, quote: { name: target.sender?.name || 'Unknown sender',
                body: target.body.slice(0, 160), revision: target.revision || 0 } });
        }
    }
    const sorted = (existingOnly ? previous.map(m => rows.get(m._id)) : [...rows.values()]).sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt) || a._id.localeCompare(b._id)).slice(-500);
    const unchanged = sorted.length === previous.length && sorted.every((m, i) => m === previous[i]);
    return { messages: unchanged ? previous : sorted, conflict };
}

// One scope owns HTTP work across transport reconnects. Eviction ends the request generation.
function createFeed(client, api, key, authorized, invalidate, makeOutbox, connected, makeReceipts, socket) {
    const committee = key[4];
    const options = { queryKey: key, exact: true };
    const cache = client.getQueryCache();
    let alive = true, generation = 0, flight;
    let online = true, gap = 0, recovered = 0, attempted = 0;
    const current = () => alive && authorized();
    const read = () => client.getQueryData(key) || empty;
    const write = patch => {
        if (current()) client.setQueryData(key, { ...read(), ...patch });
    };
    const unsubscribe = cache.subscribe(event => {
        if (event.type === 'removed' && event.query.queryKey.length === key.length &&
            key.every((part, i) => event.query.queryKey[i] === part)) {
            generation++;
            flight = undefined;
        }
    });

    function accept(input, history = false) {
        if (!current()) return false;
        const before = read();
        const { messages, conflict } = mergeRows(before.messages, input, committee, history);
        if (conflict) console.warn('Message data rejected or inconsistent');
        const older = before.older && mergeRows(before.older, input, committee, history, true).messages;
        if (history || before.messages !== messages || older !== before.older || conflict) {
            write({ messages, ...(older && { older }), ...(!before.older && messages !== before.messages ? { hasOlder: undefined } : {}),
                ...(conflict ? { warning: true } : history ? { warning: false } : {}) });
        }
        if (!conflict) {
            outbox?.reconcile(history ? messages : input);
            receipts?.received(history ? messages : input);
        }
        return !conflict;
    }

    function recover() {
        if (current() && online && gap > attempted && (read().initialized || recovery?.hasCursor()) && !flight) {
            attempted = gap;
            if (recovery) runRecovery();
            else load(true);
        }
    }

    function runRecovery(earlier = false, anchor = false) {
        if (flight || !current() || !online || !recovery ||
            (!anchor && !read().initialized && !recovery.hasCursor())) return flight;
        const version = generation, pass = gap;
        const valid = () => current() && version === generation && online && gap === pass;
        flight = Promise.resolve().then(async () => {
            if (!valid()) return;
            if (anchor) {
                await recovery.anchor(valid);
            } else if (earlier) {
                write({ loadingOlder: true, olderError: false });
                await recovery.earlier(valid);
            } else {
                await recovery.catchUp(valid);
                if (valid()) recovered = pass;
            }
        }).catch(error => {
            if (!valid()) return;
            if ([401, 403].includes(error.response?.status)) return invalidate();
            write(earlier ? { olderError: true } : { stale: true, syncError: true });
        }).finally(() => {
            if (current() && version === generation) {
                flight = undefined;
                if (!anchor) write({ syncing: false, loadingOlder: false });
                recover();
            }
        });
        return flight;
    }

    function load(force = false) {
        // Opening chat during a background-only pass still needs exactly one history GET.
        if (recovery && flight && !read().initialized && !read().loading && current()) {
            const version = generation;
            return flight.then(() => current() && version === generation && load(force));
        }
        if (!current() || flight || (!force && read().initialized)) return flight;
        if (recovery && read().initialized) return runRecovery();
        const version = generation;
        const eligible = online ? gap : -1;
        const validRequest = () => current() && generation === version;
        write({ loading: true, error: null, stale: gap > recovered });
        flight = Promise.resolve().then(async () => {
            if (!validRequest()) return;
            try {
                const { data } = await api.get('/messages');
                if (!validRequest()) return;
                const baseline = recovery?.initial(data);
                if (!Array.isArray(data?.messages) || !accept(data.messages, true)) {
                    throw new Error('Incomplete history');
                }
                recovery?.reset(baseline);
                if (eligible === gap) recovered = gap;
                write({ initialized: true, loading: false, stale: gap > recovered,
                    syncError: !!recovery && !baseline });
            } catch (error) {
                if (!validRequest()) return;
                if ([401, 403].includes(error.response?.status)) return invalidate();
                write({ loading: false, error: 'Unable to load complete message history' });
            } finally {
                if (validRequest()) {
                    flight = undefined;
                    recover();
                }
            }
        });
        return flight;
    }

    const receipts = makeReceipts?.({
        socket, api, userId: key[1], committeeId: committee, current, invalidate,
        cached: () => read().older ? [...read().messages, ...read().older] : read().messages,
        patch(statuses) {
            const previous = read().messages;
            const messages = patchStatuses(previous, statuses, key[1], committee);
            const old = read().older;
            const older = old && patchStatuses(old, statuses, key[1], committee);
            if (messages !== previous || older !== old) write({ messages, older });
        }
    });
    const outbox = makeOutbox?.({
        userId: key[1], committeeId: committee, current,
        authorized: () => current() && online && connected(),
        send: (pending, allowed) => feed.send(pending, allowed)
    });
    const recovery = api.sync && createRecovery({
        api, key, read, write, merge: mergeRows, patch: patchStatuses, outbox, receipts
    });
    const removeSignals = recovery && recoverySignals(() => runRecovery());
    const feed = {
        outbox, receipts,
        retrySync: () => runRecovery(),
        earlier: () => runRecovery(true),
        latest: () => write({ older: undefined, hasOlder: undefined, olderError: false }),
        key, load, current,
        live: message => online && accept([message]),
        changed: messages => online && Array.isArray(messages) && accept(messages),
        async change(action, rows, body) {
            if (!online || !current()) throw new Error('Offline');
            const items = rows.map(row => ({ id: row._id, revision: row.revision || 0 }));
            const { data } = await api.post('/messages/actions', { committeeId: committee, action, items, body },
                { messageCurrent: () => current() && online });
            if (!current() || !Array.isArray(data?.messages) || !accept(data.messages)) {
                throw new Error('Invalid confirmation');
            }
        },
        disconnect() {
            if (!online) return;
            online = false;
            receipts?.disconnect();
            outbox?.pause?.();
            gap++;
            if (client.getQueryData(key)) write({ stale: true });
        },
        ready() {
            online = true;
            receipts?.ready();
            outbox?.wake?.();
            recover();
            // Allow a same-turn initial history load to supply the baseline instead.
            if (recovery) queueMicrotask(() => {
                if (!read().initialized && !recovery.hasCursor()) runRecovery(false, true);
            });
        },
        async send(pending, allowed = current) {
            if (!current() || !allowed()) return false;
            const version = generation;
            try {
                const { data } = await api.post('/messages', pending, { messageCurrent: () => current() && allowed() });
                if (!current() || generation !== version) return false;
                const row = data?.message;
                if (row?.sender?._id !== key[1] || row.clientMessageId !== pending.clientMessageId ||
                    row.replyTo !== pending.replyTo || (!data.replay && row.body !== pending.body) ||
                    !accept([row])) throw new Error('Invalid confirmation');
                if (data.replay && row.revision) outbox?.reconcile([{ ...row, body: pending.body }]);
                return true;
            } catch (error) {
                if (!current() || generation !== version) return false;
                if ([401, 403].includes(error.response?.status)) invalidate();
                throw error;
            }
        },
        dispose() {
            alive = false;
            removeSignals?.();
            receipts?.dispose();
            outbox?.dispose();
            unsubscribe();
            client.removeQueries(options);
        }
    };
    return feed;
}

export function bindMessages({ socket, client, api, user, sessionId, authorized, publish, initial, makeOutbox, makeReceipts }) {
    client.setQueryDefaults(['messages'], { structuralSharing: false, retry: false,
        refetchOnMount: false, refetchOnWindowFocus: false, refetchOnReconnect: false,
        refetchInterval: false });
    let active = true, feed, listener, changes;
    const current = () => active && authorized();
    function detach() {
        if (listener) socket.off('message:new', listener);
        if (changes) socket.off('message:changed', changes);
        changes = undefined;
        listener = undefined;
    }
    function invalidate() {
        if (!active) return;
        detach();
        feed?.dispose();
        feed = undefined;
        publish(null);
    }
    function disconnect() {
        if (!active) return;
        detach();
        feed?.disconnect();
    }
    function ready(info) {
        if (!current() || !socket.connected) return;
        const committee = info?.committeeId;
        if (!sessionId || !id(user.id) || info?.userId !== user.id || !role(user.role) ||
            info.role !== user.role || !id(committee) ||
            (user.committee != null && user.committee !== committee)) return invalidate();
        if (feed && feed.key[4] !== committee) invalidate();
        if (!feed) {
            feed = createFeed(client, api, ['messages', user.id, sessionId, user.role, committee],
                current, invalidate, makeOutbox, () => socket.connected, makeReceipts, socket);
        }
        if (!listener) {
            const handle = row => {
                if (current() && socket.connected && listener === handle) feed.live(row);
            };
            listener = handle;
            socket.on('message:new', handle);
            changes = rows => {
                if (current() && socket.connected && listener === handle) feed.changed(rows);
            };
            socket.on('message:changed', changes);
        }
        feed.ready();
        publish(feed);
    }
    function rejected() {
        if (active && !socket.active) invalidate();
    }
    socket.on('socket:ready', ready);
    socket.on('disconnect', disconnect);
    socket.on('connect_error', rejected);
    socket.on('session:revoked', invalidate);
    if (initial) ready(initial);
    return () => {
        active = false;
        socket.off('socket:ready', ready);
        socket.off('disconnect', disconnect);
        socket.off('connect_error', rejected);
        socket.off('session:revoked', invalidate);
        detach();
        feed?.dispose();
    };
}

export function createSender(feed, uuid) {
    let pending, busy = false;
    return async text => {
        if (busy || !text || text.length > 2000) return false;
        busy = true;
        try {
            if (pending?.body !== text) pending = { body: text, clientMessageId: uuid() };
            if (!await feed.send(pending)) return false;
            pending = null;
            return true;
        } finally {
            busy = false;
        }
    };
}
