import {Label} from '../components/Language';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { skipToken, useQuery } from '@tanstack/react-query';
import {writable as connected} from '../services/connectivity';
import { ArrowLeft, Check, Info, Pencil, Reply, Send, Trash2, Users, X } from 'lucide-react';
import { MessageBubble, MessageInfo, Tool } from '../components/MessageInfo';
import { observeChat, receiptStatus } from '../utils/messageReceipts.js';
import { permissions } from '../utils/messagePresentation.js';
import { outgoingIndicators } from '../components/MessageStatus.js';
import { useMessages } from '../context/MessageContext';

export default function Messages() {
    const feed = useMessages();
    const navigate = useNavigate();
    const fromProfile = useLocation().state?.fromProfile;
    const viewport = useRef(null);
    useLayoutEffect(() => {
        const screen = viewport.current;
        const visual = window.visualViewport;
        const resize = () => {
            screen.style.setProperty('--msg-height', (visual?.height ?? window.innerHeight) + 'px');
            screen.style.setProperty('--msg-top', (visual?.offsetTop ?? 0) + 'px');
        };
        resize();
        document.documentElement.classList.add('msg-open');
        window.addEventListener('resize', resize);
        visual?.addEventListener('resize', resize);
        visual?.addEventListener('scroll', resize);
        return () => {
            document.documentElement.classList.remove('msg-open');
            window.removeEventListener('resize', resize);
            visual?.removeEventListener('resize', resize);
            visual?.removeEventListener('scroll', resize);
        };
    }, []);
    return <main className="msg-screen" ref={viewport}>
        {feed ? <Chat key={JSON.stringify(feed.key)} feed={feed}/> :
            <header className="msg-bar"><Tool label="Back" icon={ArrowLeft} onClick={() => fromProfile ? navigate(-1) : navigate('/', { replace: true })}/>
                <span role="status"><Label en="Waiting for committee authorization…"/></span></header>}
    </main>;
}

function Chat({ feed }) {

    const navigate = useNavigate();
    const fromProfile = useLocation().state?.fromProfile;
    const { hash } = useLocation();
    const { data } = useQuery({ queryKey: feed.key, queryFn: skipToken });
    const messages = data?.older ?? data?.messages ?? [];
    const recent = !data?.older;
    const [body, setBody] = useState('');
    const [keys, setKeys] = useState([]);
    const [draft, setDraft] = useState(null);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const { rows, busy: sending, error: sendError, warning } =
        useSyncExternalStore(feed.outbox.subscribe, feed.outbox.snapshot);
    const { sent, local } = outgoingIndicators(messages, recent ? rows : [], feed.key[1], feed.key[4]);
    const list = messages.map(row => ({ ...row, mine: sent.has(row._id), status: receiptStatus(row) }));
    for (const { row, status } of local) {
        const target = messages.find(m => m._id === row.replyTo);
        list.push({ ...row, _id: 'local-' + row.clientMessageId, sender: { _id: feed.key[1], name: 'You' },
            local: true, mine: true, status, quote: target && { name: target.sender?.name, body: target.body } });
    }
    const selected = list.filter(row => keys.includes(row._id));
    const single = selected[0];
    const allowed = permissions(selected);
    const selecting = selected.length > 0;
    const info = hash === '#info' && allowed.info;
    const editing = draft?.action === 'edit';
    const input = useRef(null);
    const chat = useRef(null);
    const pinned = useRef(true);
    const last = list.at(-1);
    const busy = sending || saving;

    useEffect(() => observeChat(chat.current, feed.receipts.viewed), [feed]);
    useEffect(() => { feed.load(); }, [feed]);
    useEffect(() => {
        if (!hash) setKeys([]);
    }, [hash]);
    useLayoutEffect(() => {
        const el = chat.current;
        if (!recent) el.scrollTop = 0;
        else if (!info && (pinned.current || last?.local)) el.scrollTop = el.scrollHeight;
    }, [recent, last?._id]);
    useEffect(() => {
        const el = chat.current;
        const observer = new ResizeObserver(() => {
            if (pinned.current && recent) el.scrollTop = el.scrollHeight;
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, [recent]);

    function cancel() {
        setKeys([]);
        if (hash === '#selection') navigate(-1);
    }
    function toggle(id) {
        if (busy) return;
        setError('');
        if (keys.includes(id)) {
            if (selected.length === 1) cancel();
            else setKeys(keys.filter(key => key !== id));
        } else if (selected.length >= 100) setError('Select up to 100 messages.');
        else {
            if (!selecting) navigate('#selection');
            setKeys([...selected.map(row => row._id), id]);
        }
    }
    function compose(action) {
        if (action === 'edit') setBody(single.body);
        else if (editing) setBody('');
        setDraft({ action, row: single });
        cancel();
        input.current.focus();
    }
    function clearDraft() {
        if (editing) setBody('');
        setDraft(null);
    }
    async function change(action, targets, value) {
        setSaving(true);
        setError('');
        try {
            await feed.change(action, targets, value);
            return true;
        } catch (err) {
            setError(err.response?.status === 409 ? 'Message changed. Select it again.' :
                'Update failed. Check your connection and message access.');
            return false;
        } finally { setSaving(false); }
    }
    async function remove() {
        const prompt='Delete ' + selected.length + ' selected message(s) for everyone?';
        if (busy || !allowed.remove || !window.confirm(prompt)) return;
        if (await change('delete', selected)) {
            if (keys.includes(draft?.row._id)) clearDraft();
            cancel();
        }
    }
    async function send(event) {
        event.preventDefault();
        if(!connected())return setError('Reconnect before sending');
        if (busy || !body.trim()) return;
        setError('');
        const ok = editing ? await change('edit', [draft.row], body.trim()) :
            await feed.outbox.submit(body.trim(), draft?.row._id);
        if (ok && feed.current()) {
            setBody('');
            setDraft(null);
            if (!editing && !recent) feed.latest();
        }
    }
    const source = draft && (list.find(m => m._id === draft.row._id) || draft.row);
    return <div className="chat"
        onPointerDownCapture={e => { if (!e.target.closest('.chat-compose')) input.current?.blur(); }}
        onKeyDown={e => {
            if (e.key === 'Escape' && !info) {
                if (selecting) cancel();
                else if (draft) clearDraft();
                else input.current.blur();
            }
        }}>
        <header className="msg-bar">
            {selecting ? <>
                <Tool label="Cancel selection" icon={ArrowLeft} onClick={cancel}/>
                <strong aria-live="polite" aria-label={selected.length + ' selected'}>{selected.length}</strong>
                <Tool label="Reply" icon={Reply} disabled={!allowed.reply || busy} onClick={() => compose('reply')}/>
                <Tool label="Edit" icon={Pencil} disabled={!allowed.edit || busy} onClick={() => compose('edit')}/>
                <Tool label="Delete" icon={Trash2} disabled={!allowed.remove || busy} onClick={remove}/>
                <Tool label="Info" icon={Info} disabled={!allowed.info} onClick={() => navigate('#info')}/>
            </> : <>
                <Tool label={fromProfile?"Back to Profile":"Back to Home"} icon={ArrowLeft} onClick={() => fromProfile ? navigate(-1) : navigate('/', { replace: true })}/>
                <span className="msg-avatar"><Users size={20}/></span>
                <h1><Label en="Committee Group"/></h1>
            </>}
        </header>
        {data?.syncing ? <p role="status"><Label en="Recovering missed updates…"/></p> :
            data?.syncError ? <p role="alert"><Label en="Recovery incomplete."/> <button type="button"
                onClick={feed.retrySync}><Label en="Retry sync"/></button></p> :
                data?.stale && <p role="status"><Label en="Messages may be out of date."/></p>}
        {data?.evidenceMissing && <p role="status"><Label en="Some messages have no receipt evidence."/></p>}
        {data?.olderError && <p role="alert"><Label en="Earlier messages unavailable."/></p>}
        {((messages.length >= 500 && data?.hasOlder !== false) || !recent) && <div className="msg-pages">
            {data?.hasOlder !== false && <button type="button" disabled={data?.syncing || data?.loadingOlder}
                onClick={feed.earlier}><Label en="Earlier messages"/></button>}
            {!recent && <button type="button" disabled={data?.loadingOlder} onClick={feed.latest}><Label en="Latest messages"/></button>}
        </div>}
        {data?.warning && <p role="alert"><Label en="Some messages could not be verified."/></p>}
        {warning && <p role="alert"><Label en={warning}/></p>}
        {data?.error && <p role="alert"><Label en={data.error}/> <button type="button" onClick={() => feed.load(true)}><Label en="Retry"/></button></p>}
        <div className="chat-body" ref={chat} onScroll={e => {
            const el = e.currentTarget;
            pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}>
            {!data?.initialized && !data?.error && <p><Label en="Loading messages..."/></p>}
            {data?.initialized && !list.length && <p><Label en="No messages yet"/></p>}
            {list.map((row, index) => <MessageBubble key={row._id} row={row}
                first={!index || !row.sender || row.sender._id !== list[index - 1].sender?._id}
                selected={keys.includes(row._id)} selecting={selecting} toggle={() => toggle(row._id)}/>)}
        </div>
        {info && <MessageInfo feed={feed} row={single} onClose={() => navigate(-1)}/>}
        {(error || sendError) && <p role="alert"><Label en={error || sendError}/></p>}
        {draft && <div className="msg-draft">
            <div><b>{editing ? <Label en="Editing message"/> : <><Label en="Reply to"/> {source.sender?.name || <Label en="Unknown sender"/>}</>}</b>
                <span>{source.body}</span></div>
            <Tool label="Cancel draft" icon={X} onClick={clearDraft}/>
        </div>}
        <form className="chat-compose" onSubmit={send}>
            <input ref={input} placeholder="Type message..." aria-label="Message" value={body}
                maxLength={2000} readOnly={busy} onChange={event => setBody(event.target.value)}/>
            <button type="submit" aria-label={editing ? 'Save edit' : 'Send'} disabled={busy || !body.trim()}>
                {editing ? <Check size={20}/> : <Send size={19}/>}
            </button>
        </form>
    </div>;
}
