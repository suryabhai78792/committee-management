const LEASE = 45000;
const MAX_DELAY = 60000;

function retryAfter(error, now) {
    const value = error?.response?.headers?.['retry-after'];
    if (value == null) return 0;
    const seconds = Number(value);
    const date = Number.isFinite(seconds) ? now + seconds * 1000 : Date.parse(value);
    return Number.isSafeInteger(date) ? date : 0;
}

// Called inside a single readwrite transaction. A crashed tab leaves a bounded lease.
export function claim(rows, put, now) {
    const held = rows.find(r => r.retry?.kind === 'lease' && r.retry.at > now);
    if (held) return { wakeAt: held.retry.at };
    const limited = rows.find(r => r.retry?.kind === 'limit' && r.retry.at > now);
    if (limited) return { wakeAt: limited.retry.at };
    const eligible = rows.filter(r => r.retry?.kind !== 'stop');
    const row = eligible.find(r => !r.retry || r.retry.at <= now);
    if (!row) return { wakeAt: eligible.reduce((min, r) => Math.min(min, r.retry.at), Infinity) };
    const retry = { kind: 'lease', at: now + LEASE, attempt: row.retry?.attempt || 0 };
    const leased = { ...row, retry };
    put(leased);
    return { row: leased };
}

export function outcome(error, attempt, now) {
    const status = error?.response?.status;
    if (status >= 400 && status < 500 && ![401, 403, 408, 425, 429].includes(status)) {
        return { kind: 'stop', at: 0, attempt };
    }
    const delay = Math.min(MAX_DELAY, 1000 * 2 ** attempt);
    const deadline = retryAfter(error, now);
    return { kind: status === 429 || deadline > now ? 'limit' : 'wait',
        at: Math.max(now + delay, deadline), attempt: Math.min(6, attempt + 1) };
}

export function createRetry({ scope, authorized, run, send, warn, cleanupPending,
    locks = globalThis.navigator?.locks,
    events = globalThis.window, clock = globalThis }) {
    let disposed = false, running = false, requested = false, timer;
    const active = () => !disposed && authorized();
    const now = () => clock.Date.now();
    const cancel = () => {
        clock.clearTimeout(timer);
        timer = undefined;
    };

    async function step() {
        if (!active()) return;
        const result = await run((rows, put) => active() ? claim(rows, put, now()) : null);
        if (!active() || !result) return;
        const { row, wakeAt } = result;
        if (!row) return wakeAt;
        const { userId, committeeId, body, clientMessageId, retry } = row;
        const allowed = () => active() && userId === scope[0] && committeeId === scope[1]
            && now() < retry.at;
        if (!allowed()) return retry.at;
        let failure;
        try {
            if (await send({ body, clientMessageId, ...(row.replyTo && { replyTo: row.replyTo }) }, allowed)) {
                // Cache reconciliation is queued before the next storage transaction.
                return now();
            }
        } catch (error) {
            failure = error;
        }
        const next = outcome(failure, retry.attempt, now());
        if (next.kind === 'stop') warn('A pending message was rejected. Automatic retry stopped.');
        await run((rows, put) => {
            const saved = rows.find(item => item.clientMessageId === clientMessageId);
            if (saved?.retry?.kind === 'lease' && saved.retry.at === retry.at &&
                saved.body === body && saved.createdAt === row.createdAt) put({ ...saved, retry: next });
        });
        return now();
    }

    async function wake() {
        if (!active()) return;
        cancel();
        if (running) {
            requested = true;
            return;
        }
        running = true;
        let due;
        try {
            do {
                requested = false;
                due = locks ? await locks.request('committee-outbox:' + scope.join(':'), step)
                    : await step();
            } while (active() && (requested || due <= now()));
        } catch {
            warn('Outbox storage unavailable. Pending messages will be checked again.');
            due = now() + MAX_DELAY;
        } finally {
            running = false;
            if (cleanupPending()) due = Math.min(due ?? Infinity, now() + MAX_DELAY);
            if (active() && Number.isFinite(due)) {
                timer = clock.setTimeout(wake, Math.max(1, Math.min(2147483647, due - now())));
            }
        }
    }

    const signals = ['online', 'pageshow', 'focus'];
    signals.forEach(name => events?.addEventListener(name, wake));
    return {
        wake, cancel,
        dispose() {
            disposed = true;
            cancel();
            signals.forEach(name => events?.removeEventListener(name, wake));
        }
    };
}
