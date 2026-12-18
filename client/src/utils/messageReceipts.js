// Only this module can attach an authenticated aggregate to a validated cache row.
const receipt = Symbol('receipt');
const levels = ['Sent', 'Delivered', 'Read'];
export const receiptStatus = message => message[receipt] || 'Sent';

export function patchStatuses(messages, statuses, userId, committeeId) {
    const changes = new Map(statuses.map(s => [s.messageId, s.status]));
    let changed = false;
    const next = messages.map(message => {
        const status = changes.get(message._id);
        if (message.committee !== committeeId || message.sender?._id !== userId ||
            message.type !== 'group' || levels.indexOf(status) <= levels.indexOf(receiptStatus(message))) {
            return message;
        }
        changed = true;
        return { ...message, [receipt]: status };
    });
    return changed ? next : messages;
}

export function keepStatus(previous, message) {
    return previous?.[receipt] ? { ...message, [receipt]: previous[receipt] } : message;
}

export function unreadLabel(count) {
    if (!Number.isSafeInteger(count) || count <= 0) return null;
    return count > 99 ? '99+' : String(count);
}

export function createReceipts({ socket, api, userId, committeeId, current, cached, patch, invalidate }) {
    const pending = new Map();
    const subscribers = new Set();
    let online = false, disposed = false, busy = false, dirty = false;
    let count = null, timer, failures = 0, revision = 0;
    const active = () => !disposed && current();
    const scoped = data => data?.userId === userId && data.committeeId === committeeId;
    const post = (path, body) => api.post(path, { ...body, committeeId }, { messageCurrent: active });

    function enqueue(id, kind) {
        if (pending.get(id) !== 'read') pending.set(id, kind);
    }

    function schedule(delay = 40) {
        if (!online || !active() || busy || timer != null || (!dirty && !pending.size)) return;
        timer = setTimeout(flush, delay);
    }

    async function flush() {
        timer = undefined;
        if (busy || !online || !active()) return;
        busy = true;
        dirty = false;
        const batch = { delivered: [], read: [], summary: [] };
        for (const [id, kind] of [...pending].slice(0, 500)) {
            pending.delete(id);
            batch[kind].push(id);
        }
        try {
            const { data } = await post('/messages/receipts', batch);
            if (!active()) return;
            if (!scoped(data) || !Array.isArray(data.statuses) ||
                !Number.isSafeInteger(data.unreadMessages) || data.unreadMessages < 0) {
                throw new Error('Invalid receipt response');
            }
            const requested = new Set(batch.summary);
            patch(data.statuses.filter(s => requested.has(s?.messageId)));
            revision++;
            count = data.unreadMessages;
            subscribers.forEach(fn => fn());
            failures = 0;
        } catch (error) {
            if (!active()) return;
            const status = error.response?.status;
            if (status === 401 || status === 403) return invalidate();
            if (!status || status >= 500 || [408, 429].includes(status)) {
                for (const [kind, ids] of Object.entries(batch)) {
                    for (const id of ids) enqueue(id, kind);
                }
                dirty = true;
                failures = Math.min(7, failures + 1);
            }
        } finally {
            busy = false;
            schedule(failures ? Math.min(60000, 500 * 2 ** failures) : 40);
        }
    }

    function received(messages) {
        if (!active()) return;
        for (const message of messages) {
            if (message.committee !== committeeId || message.type !== 'group') continue;
            enqueue(message._id, message.sender?._id === userId ? 'summary' : 'delivered');
        }
        schedule();
    }

    function changed(event) {
        if (!active() || !online || !scoped(event) || !Array.isArray(event.messageIds)) return;
        const ids = new Set(event.messageIds);
        for (const m of cached()) {
            if (ids.has(m._id) && m.sender?._id === userId) enqueue(m._id, 'summary');
        }
        if (!ids.size) dirty = true;
        schedule();
    }
    const events = ['message:delivered', 'message:read', 'message:unread'];
    events.forEach(name => socket.on(name, changed));

    return {
        received,
        ready() {
            if (online) return;
            online = true;
            dirty = true;
            received(cached());
        },
        disconnect() {
            online = false;
            clearTimeout(timer);
            timer = undefined;
        },
        viewed(id) {
            if (!active() || !cached().some(m => m._id === id && m.committee === committeeId &&
                m.type === 'group' && m.sender?._id !== userId)) return;
            enqueue(id, 'read');
            schedule();
        },
        async info(id) {
            if (!active() || !cached().some(m => m._id === id && m.sender?._id === userId)) return null;
            try {
                const { data } = await post('/messages/' + id + '/info', {});
                if (active() && scoped(data) && data.messageId === id && Array.isArray(data.recipients)) {
                    return data.recipients;
                }
            } catch (error) {
                if (active() && [401, 403].includes(error.response?.status)) invalidate();
            }
            return null;
        },
        subscribe(fn) {
            subscribers.add(fn);
            return () => subscribers.delete(fn);
        },
        unread: () => count,
        revision: () => revision,
        recovered(value, expected) {
            if (!active()) return;
            if (!busy && expected === revision) {
                count = value;
                revision++;
                subscribers.forEach(fn => fn());
            }
            // A concurrent acknowledgement can predate the recovery response.
            dirty = true;
            schedule();
        },
        dispose() {
            disposed = true;
            clearTimeout(timer);
            events.forEach(name => socket.off(name, changed));
            pending.clear();
            subscribers.clear();
        }
    };
}

// Re-observe after focus or visibility changes so stale intersection data never marks a read.
export function observeChat(root, viewed, doc = document, win = window) {
    let observer;
    const seen = new WeakSet();
    const visible = () => doc.visibilityState === 'visible' && doc.hasFocus() &&
        !doc.querySelector('dialog[open], .drawer-overlay');
    function refresh() {
        observer?.disconnect();
        observer = null;
        if (!visible() || !win.IntersectionObserver) return;
        const next = new win.IntersectionObserver(entries => {
            if (observer !== next || !visible()) return;
            for (const entry of entries) {
                const node = entry.target;
                if (!entry.isIntersecting || entry.intersectionRect.width <= 0 ||
                    entry.intersectionRect.height <= 0 || !root.contains(node) || seen.has(node)) continue;
                seen.add(node);
                viewed(node.dataset.receipt);
                next.unobserve(node);
            }
        });
        observer = next;
        root.querySelectorAll('[data-receipt]').forEach(node => { if (!seen.has(node)) next.observe(node); });
    }
    const overlays = new win.MutationObserver(records => {
        if (records.some(record => record.type === 'attributes' ||
            [...record.addedNodes, ...record.removedNodes].some(node =>
                node.nodeType === 1 && (root.contains(node) || node.matches('dialog, .drawer-overlay'))))) {
            refresh();
        }
    });
    overlays.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
    doc.addEventListener('visibilitychange', refresh);
    win.addEventListener('focus', refresh);
    win.addEventListener('blur', refresh);
    refresh();
    return () => {
        observer?.disconnect();
        observer = null;
        overlays.disconnect();
        doc.removeEventListener('visibilitychange', refresh);
        win.removeEventListener('focus', refresh);
        win.removeEventListener('blur', refresh);
    };
}
