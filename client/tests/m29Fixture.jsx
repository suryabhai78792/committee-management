import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Messages from '../src/pages/Messages.jsx';
import { bindMessages } from '../src/utils/messageCache.js';
import { createOutbox, storage } from '../src/utils/messageOutbox.js';
import { createRetry } from '../src/utils/messageRetry.js';

const report = body => fetch(location.pathname + '/result', { method: 'POST', body });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const check = (condition, label) => { if (!condition) throw Error(label); };
const waitFor = async (condition, label) => {
    for (let i = 0; i < 100; i++) {
        if (condition()) return;
        await sleep(40);
    }
    throw Error(label);
};
const userId = 'a'.repeat(24), committeeId = 'b'.repeat(24);
const user = { id: userId, role: 'Member', committee: committeeId };
const current = () => true;
const makeOutbox = opts => createOutbox({ ...opts, coordinator: createRetry });
const select = selector => document.querySelector(selector);

async function run() {
    if (!sessionStorage.pending) {
        const box = makeOutbox({ userId, committeeId, current, authorized: () => false,
            send: () => report('FAIL offline dispatch') });
        await box.restored;
        check(await box.submit('offline'), 'durable enqueue');
        sessionStorage.pending = box.snapshot().rows[0].clientMessageId;
        location.reload();
        return;
    }
    let gets = 0, posts = 0;
    const client = new QueryClient();
    const socket = { connected: true, on() {}, off() {} };
    const history = Promise.withResolvers();
    const row = { _id: 'c'.repeat(24), sender: { _id: userId, role: user.role, name: 'Member' },
        committee: committeeId, body: 'offline', type: 'group', createdAt: new Date().toISOString(),
        clientMessageId: sessionStorage.pending };
    const api = {
        get() { gets++; return history.promise; },
        async post(url, data) {
            posts++;
            check(data.clientMessageId === row.clientMessageId, 'restored ID');
            return { data: { message: row } };
        }
    };
    const dispose = bindMessages({ user, sessionId: 'fixture', socket, client, api, authorized: current,
        initial: { userId, role: user.role, committeeId }, makeOutbox,
        makeReceipts: () => ({ received() {}, ready() {}, dispose() {}, viewed() {},
            info: async () => [{ userId, name: 'Fixture recipient' }] }),
        publish: feed => { window.fixtureFeed = feed; } });
    const feed = window.fixtureFeed;
    const load = feed.load();
    const incoming = { ...row, _id: 'd'.repeat(24), body: 'during load',
        sender: { ...row.sender, _id: 'e'.repeat(24) } };
    feed.live(incoming);
    history.resolve({ data: { messages: [], userId, committeeId } });
    await load;
    await waitFor(() => posts && !feed.outbox.snapshot().rows.length, 'retry confirmation');
    check(!(await storage.list([userId, committeeId])).length, 'durable cleanup');
    await report('IN02 PASS IndexedDB reload and authorized retry');
    const read = () => client.getQueryData(feed.key);
    const prev = read().messages.find(m => m._id === incoming._id);
    check(prev && read().messages.length === 2, 'race');
    feed.live(row);
    check(read().messages.includes(prev) && read().messages.length === 2, 'duplicate');
    const root = createRoot(select('#root'));
    root.render(<QueryClientProvider client={client}><MemoryRouter><Messages /></MemoryRouter></QueryClientProvider>);
    await waitFor(() => select('.mine [aria-label="Sent"]'), 'sent label');
    const idle = performance.now();
    for (const width of [1100, 360]) {
        select('#root').style.width = width + 'px';
        const mine = select('.bubble.mine');
        check(mine.getBoundingClientRect().width > 0, 'visible bubble');
        check(!select('.bubble:not(.mine) button'), 'recipient info hidden');
        mine.dispatchEvent(width === 360
            ? new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', isPrimary: true })
            : new MouseEvent('contextmenu', { bubbles: true }));
        await waitFor(() => select('[aria-label="Info"]:enabled'), 'selection toolbar');
        select('[aria-label="Info"]').click();
        await waitFor(() => select('dialog[open] strong'), 'recipient dialog');
        select('dialog button').click();
        await waitFor(() => !select('dialog'), 'close');
        select('[aria-label="Cancel selection"]').click();
        await waitFor(() => !select('.selected'), 'clear selection');
    }
    client.setQueryData(feed.key, { ...read(), syncError: true });
    await waitFor(() => select('[role="alert"]')?.textContent.includes('Retry sync'), 'recovery alert');
    await report('IN09 PASS context menu, touch hold, accessible Sent and recovery alert');
    await sleep(60000);
    check(gets === 1 && posts === 1 && performance.now() - idle >= 60000, 'idle traffic');
    await report('IN08 PASS live/history race, duplicate and 60s idle');
    root.unmount();
    dispose();
    await report('PASS');
}
run().catch(error => report('FAIL ' + error.message));
