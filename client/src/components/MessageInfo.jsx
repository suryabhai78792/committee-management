import { useEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';

const format = value => value ? new Date(value).toLocaleString('en-IN') : 'Not acknowledged';

export function MessageInfo({ feed, messageId, onClose }) {
    const dialog = useRef(null);
    const [rows, setRows] = useState(undefined);
    useEffect(() => {
        let mounted = true;
        const node = dialog.current;
        node.showModal();
        feed.receipts.info(messageId).then(result => {
            if (mounted && feed.current()) setRows(result);
        });
        return () => {
            mounted = false;
            node.close();
        };
    }, [feed, messageId]);
    return (
        <dialog ref={dialog} aria-labelledby="message-info-heading" onCancel={onClose}
            style={{ width: 'min(92vw, 26rem)', maxHeight: '75vh', margin: 'auto', padding: 18,
                background: '#20283b', color: 'white', border: 0, borderRadius: 14, overflow: 'auto' }}>
            <button type="button" onClick={onClose} style={{ float: 'right' }}>Close</button>
            <h2 id="message-info-heading">Message information</h2>
            {rows === undefined && <p role="status">Loading recipients…</p>}
            {rows === null && <p role="alert">Message information unavailable.</p>}
            {rows?.length === 0 && <p>No recipient snapshot available.</p>}
            {rows?.map(row => (
                <section key={row.userId} style={{ marginTop: 16, overflowWrap: 'anywhere' }}>
                    <strong>{row.name || 'Unavailable recipient'}</strong>
                    <small style={{ display: 'block' }}>{row.userId}</small>
                    <div>Delivered · {format(row.deliveredAt)}</div>
                    <div>Read · {format(row.readAt)}</div>
                </section>
            ))}
        </dialog>
    );
}

export function MessageBubble({ id, mine, open, children }) {
    const timer = useRef(null);
    const start = useRef(null);
    const cancel = () => clearTimeout(timer.current);
    useEffect(() => cancel, []);
    if (!mine) return <div className="bubble">{children}</div>;
    return (
        <div className="bubble mine"
            onContextMenu={event => { event.preventDefault(); cancel(); open(id); }}
            onPointerDown={event => {
                cancel();
                if (event.isPrimary && event.pointerType === 'touch') {
                    start.current = { x: event.clientX, y: event.clientY };
                    timer.current = setTimeout(() => open(id), 550);
                }
            }}
            onPointerMove={event => {
                const point = start.current;
                if (point && Math.hypot(event.clientX - point.x, event.clientY - point.y) > 8) cancel();
            }} onPointerLeave={cancel} onPointerCancel={cancel} onPointerUp={cancel}>
            <button type="button" aria-label="Message information" title="Message information"
                style={{ float: 'right', padding: 5, color: 'inherit', background: 'transparent' }}
                onClick={() => open(id)}><Info size={16} aria-hidden="true"/></button>
            {children}
        </div>
    );
}
