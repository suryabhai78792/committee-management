import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { skipToken, useQuery } from '@tanstack/react-query';
import { Send, Smile } from 'lucide-react';
import { MessageBubble, MessageInfo } from '../components/MessageInfo';
import { observeChat, receiptStatus } from '../utils/messageReceipts.js';
import MessageStatus, { outgoingIndicators } from '../components/MessageStatus.js';
import { useMessages } from '../context/MessageContext';

export default function Messages() {
    const feed = useMessages();
    if (!feed) return <p role="status">Waiting for committee authorization...</p>;
    return <Chat key={JSON.stringify(feed.key)} feed={feed} />;
}

function Chat({ feed }) {
    const { data } = useQuery({ queryKey: feed.key, queryFn: skipToken });
    const messages = data?.older ?? data?.messages ?? [];
    const recent = !data?.older;
    const loadError = data?.error;
    const loading = !data?.initialized && !loadError;
    const [body, setBody] = useState('');
    const { rows, busy: sending, error: sendError, warning } =
        useSyncExternalStore(feed.outbox.subscribe, feed.outbox.snapshot);
    const { sent, local } = outgoingIndicators(messages, recent ? rows : [], feed.key[1], feed.key[4]);
    const end = useRef(null);
    const chat = useRef(null);
    const [info, setInfo] = useState(null);
    useEffect(() => observeChat(chat.current, feed.receipts.viewed), [feed]);

    useEffect(() => { feed.load(); }, [feed]);
    useEffect(() => {
        if (recent) end.current?.scrollIntoView({ behavior: 'auto' });
        else if (chat.current) chat.current.scrollTop = 0;
    }, [recent, messages.at(-1)?._id, local.at(-1)?.row.clientMessageId]);

    async function send(event) {
        event.preventDefault();
        if (sending) return;
        if (await feed.outbox.submit(body.trim()) && feed.current()) {
            setBody('');
            if (!recent) feed.latest();
        }
    }

    return (
        <div className="chat">

            <div className="chat-heading">

                <div className="avatar">C</div>

                <div>

                    <b>Committee Group</b>

                    <small>
                        Committee group messages
                    </small>

                </div>

            </div>


            {data?.syncing ? <p role="status">Recovering missed updates…</p> :
                data?.syncError ? <p role="alert">Recovery incomplete. <button type="button"
                    onClick={feed.retrySync}>Retry sync</button></p> :
                    data?.stale && <p role="status">Messages may be out of date.</p>}
            {data?.evidenceMissing && <p role="status">Some messages have no receipt evidence.</p>}
            {data?.olderError && <p role="alert">Earlier messages unavailable.</p>}
            {((messages.length >= 500 && data?.hasOlder !== false) || !recent) && (
                <div>
                    {data?.hasOlder !== false && <button type="button"
                        disabled={data?.syncing || data?.loadingOlder} onClick={feed.earlier}>
                        Earlier messages
                    </button>}
                    {!recent && <button type="button" disabled={data?.loadingOlder}
                        onClick={feed.latest}>Latest messages</button>}
                </div>
            )}
            {data?.warning && <p role="alert">Some messages could not be verified.</p>}
            {warning && <p role="alert">{warning}</p>}
            {loadError && (

                <div role="alert">

                    {loadError}

                    {' '}

                    <button
                        type="button"
                        onClick={() => feed.load(true)}
                    >
                        Retry
                    </button>

                </div>

            )}


            <div className="chat-body" ref={chat}>

                {loading && (

                    <p>Loading messages...</p>

                )}


                {!loading &&
                    !loadError &&
                    messages.length === 0 && local.length === 0 && (

                    <p>No messages yet</p>

                )}


                {messages.map(message => (

                    <MessageBubble key={message._id} id={message._id}
                        mine={sent.has(message._id)} open={setInfo}>

                        <small>

                            {message.sender?.name ||
                                'Unknown Sender'}

                        </small>

                        <p data-receipt={sent.has(message._id) ? undefined : message._id}>{message.body}</p>

                        <time>

                            {new Date(
                                message.createdAt
                            ).toLocaleTimeString('en-IN', {

                                hour: '2-digit',

                                minute: '2-digit'

                            })}

                            {sent.has(message._id) && <MessageStatus status={receiptStatus(message)} />}
                        </time>

                    </MessageBubble>

                ))}

                {local.map(({ row, status }) => (
                    <div className="bubble mine" key={row.clientMessageId}>
                        <small>{status} · Saved on this device</small>
                        <p>{row.body}</p>
                        <time dateTime={row.createdAt}>
                            {new Date(row.createdAt).toLocaleTimeString('en-IN')}
                            <MessageStatus status={status} />
                        </time>
                    </div>
                ))}
                <div ref={end}/>

            </div>


            {info && sent.has(info) &&
                <MessageInfo key={info} feed={feed} messageId={info} onClose={() => setInfo(null)} />}

            {sendError && (

                <div role="alert">

                    {sendError}

                </div>

            )}


            <form
                className="chat-compose"
                onSubmit={send}
            >

                <Smile/>

                <input
                    placeholder="Type message..."
                    value={body}
                    maxLength={2000}
                    disabled={sending}
                    onChange={event =>
                        setBody(event.target.value)
                    }
                />

                <button
                    type="submit"
                    aria-label={
                        sending ? 'Sending' : 'Send'
                    }
                    disabled={
                        sending || !body.trim()
                    }
                >

                    <Send/>

                </button>

            </form>

        </div>

    );

}
