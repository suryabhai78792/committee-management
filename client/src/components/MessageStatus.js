import { createElement } from 'react';
import { Clock, Check, CheckCheck, AlertCircle } from 'lucide-react';

const gray = '#e5e7eb';
const indicators = new Map([
    ['Pending', [Clock, gray, 'Waiting for server confirmation']],
    ['Sent', [Check, gray, 'Saved by the server']],
    ['Delivered', [CheckCheck, gray, 'All intended recipients acknowledged delivery']],
    ['Read', [CheckCheck, '#86efac', 'All intended recipients acknowledged reading']],
    ['Failed', [AlertCircle, '#fca5a5', 'Message permanently rejected']]
]);

export default function MessageStatus({ status }) {
    const indicator = indicators.get(status);
    if (!indicator) return null;
    const [Icon, color, description] = indicator;
    return createElement('span', {
        role: 'img', 'aria-label': status, title: status + ' — ' + description,
        style: { display: 'inline-flex', verticalAlign: 'middle', marginInlineStart: 5,
            color, backgroundColor: '#20283b', borderRadius: 5, padding: 1 }
    }, createElement(Icon, { size: 14, strokeWidth: 2.5, 'aria-hidden': true }));
}

// Inputs are the validated server cache and the durable outbox for this feed.
// Aggregate status is supplied separately by the authenticated receipt cache.
export function outgoingIndicators(messages, rows, userId, committeeId) {
    const confirmed = new Map();
    const sent = new Set();
    for (const message of messages) {
        if (message.type !== 'group' || message.committee !== committeeId ||
            message.sender?._id !== userId || !message._id) continue;
        sent.add(message._id);
        if (message.clientMessageId) confirmed.set(message.clientMessageId, message.body);
    }

    const local = [];
    for (const row of rows) {
        if (row.userId !== userId || row.committeeId !== committeeId ||
            confirmed.get(row.clientMessageId) === row.body) continue;
        local.push({ row, status: row.retry?.kind === 'stop' ? 'Failed' : 'Pending' });
    }
    return { sent, local };
}
