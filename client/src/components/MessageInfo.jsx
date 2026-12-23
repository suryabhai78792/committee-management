import {Label} from './Language';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { initials, recipientGroups, sections } from '../utils/messagePresentation.js';
import MessageStatus from './MessageStatus.js';

export function Avatar({ name }) {
    return <span className="msg-avatar" aria-hidden="true">{initials(name)}</span>;
}

export function Tool({ label, icon: Icon, ...props }) {
    return <button type="button" className="msg-tool" aria-label={label} title={label} {...props}>
        <Icon size={21} strokeWidth={2} aria-hidden="true" />
    </button>;
}

const date = value => new Date(value).toLocaleString('en-IN');

export function MessageInfo({ feed, row, onClose }) {
    const dialog = useRef(null);
    const [rows, setRows] = useState(undefined);
    useEffect(() => {
        let active = true;
        const el = dialog.current;
        el.showModal();
        if (!row.local) feed.receipts.info(row._id).then(result => {
            if (active && feed.current()) setRows(result);
        });
        return () => { active = false; el.close(); };
    }, [feed, row._id, row.local]);
    const groups = recipientGroups(rows);
    return <dialog ref={dialog} className="msg-info" aria-labelledby="msg-info-title"
        onCancel={event => { event.preventDefault(); onClose(); }}>
        <header className="msg-bar">
            <Tool label="Back to conversation" icon={ArrowLeft} onClick={onClose}/>
            <h2 id="msg-info-title"><Label en="Message info"/></h2>
        </header>
        <div className="msg-info-body">
            <div className="msg-preview">
                <p>{row.body}</p>
                <small><Label en={row.local ? 'Saved locally' : 'Sent'}/> · {date(row.createdAt)}</small>
            </div>
            {row.local ? <p role="status"><Label en="Local submission"/> · <Label en={row.status}/>. <Label en="No recipient evidence available"/></p>
                : rows === undefined ? <p role="status"><Label en="Loading recipients…"/></p>
                : rows === null ? <p role="alert"><Label en="Message information unavailable."/></p>
                : !rows.length && <p><Label en="No recipient snapshot available."/></p>}
            {sections.map(status => <section key={status}>
                <h3><MessageStatus status={status}/><Label en={status}/><span>{rows ? groups[status].length : '—'}</span></h3>
                {!groups[status].length && <small><Label en={!rows ? 'No recipient evidence available' :
                    status === 'Pending' || status === 'Failed' ? 'No recipient-level evidence' : 'No recipients'}/></small>}
                {groups[status].map(person => <div className="msg-person" key={person.userId}>
                    <Avatar name={person.name}/>
                    <div><strong>{person.name || 'Unavailable recipient'}</strong>
                        {person.deliveredAt && <small><Label en="Delivered"/> · {date(person.deliveredAt)}</small>}
                        {person.readAt && <small><Label en="Read"/> · {date(person.readAt)}</small>}
                        {status === 'Sent' && <small><Label en="Awaiting acknowledgement"/></small>}
                    </div>
                </div>)}
            </section>)}
        </div>
    </dialog>;
}

export function MessageBubble({ row, first, selected, selecting, toggle }) {
    const press = useRef(null);
    const consumed = useRef(false);
    function cancel() {
        clearTimeout(press.current?.timer);
        press.current = null;
    }
    useEffect(() => cancel, []);
    const name = row.sender?.name || 'Unknown sender';
    return <div className={'msg-row' + (row.mine ? ' outgoing' : '') + (first ? ' first' : '') +
        (selected ? ' selected' : '')}>
        {first && <Avatar name={name}/>}
        <div className={'bubble' + (row.mine ? ' mine' : '')} role="button" tabIndex={0}
            aria-pressed={selected} aria-label={'Select message from ' + name + ': ' + row.body}
            onKeyDown={e => {
                if (['Enter', ' ', 'ContextMenu'].includes(e.key) && !e.repeat) {
                    e.preventDefault(); toggle();
                }
            }}
            onPointerDown={e => {
                cancel();
                consumed.current = false;
                if (!e.isPrimary || e.pointerType !== 'touch') return;
                press.current = { x: e.clientX, y: e.clientY, timer: setTimeout(() => {
                    consumed.current = true;
                    toggle();
                    cancel();
                }, 520) };
            }}
            onPointerMove={e => {
                const point = press.current;
                if (point && Math.hypot(e.clientX - point.x, e.clientY - point.y) > 8) {
                    consumed.current = true; cancel();
                }
            }}
            onPointerUp={cancel} onPointerLeave={cancel} onPointerCancel={cancel}
            onContextMenu={e => {
                e.preventDefault();
                if (e.nativeEvent.pointerType !== 'touch' && !e.nativeEvent.sourceCapabilities?.firesTouchEvents) {
                    cancel();
                    toggle();
                }
            }}
            onClick={() => { if (selecting && !consumed.current) toggle(); }}>
            {first && <b className="msg-name">{name}</b>}
            {row.replyTo && !row.deletedAt && <blockquote>
                <b>{row.quote?.name || 'Reply'}</b>{row.quote?.body || 'Original unavailable'}
            </blockquote>}
            <p className={row.deletedAt ? 'removed' : undefined}
                data-receipt={row.mine ? undefined : row._id}>{row.body}</p>
            <time dateTime={row.createdAt}>
                {row.editedAt && !row.deletedAt && <><Label en="Edited"/> · </>}
                {row.local && <><Label en={row.status}/> · </>}
                {new Date(row.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                {row.mine && <MessageStatus status={row.status}/>}
            </time>
        </div>
    </div>;
}
