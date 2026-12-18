import { createContext, useContext, useLayoutEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';
import api from '../services/api';
import { bindMessages } from '../utils/messageCache.js';
import { createOutbox, guardedPost } from '../utils/messageOutbox.js';

import { createReceipts } from '../utils/messageReceipts.js';
import { createRetry } from '../utils/messageRetry.js';

const MessageContext = createContext(null);

export function MessageProvider({ children }) {
    const client = useQueryClient();
    const { user, sessionId, token, loading, authError } = useAuth();
    const { socket, ready, committeeId } = useSocket();
    const [binding, setBinding] = useState(null);
    const enabled = Boolean(socket && user && token && sessionId && !loading && !authError);
    const userId = user?.id;
    const role = user?.role;
    const assignment = user?.committee;

    useLayoutEffect(() => {
        setBinding(null);
        if (!enabled) return;
        // Snapshot readiness only at attachment. Later transitions arrive on this socket.
        return bindMessages({
            client, socket, sessionId, makeReceipts: createReceipts,
            makeOutbox: options => createOutbox({
                ...options, coordinator: createRetry,
                send: (row, allowed) => options.send({ ...row, committeeId: options.committeeId }, allowed)
            }),
            api: { get: api.get, post: guardedPost(api, token), sync: guardedPost(api, token) },
            user: { id: userId, role, committee: assignment },
            authorized: () => localStorage.getItem('committee_token') === token
                && localStorage.getItem('committee_session_id') === sessionId,
            initial: ready ? { userId, role, committeeId } : null,
            publish: feed => setBinding(feed ? { socket, feed } : null)
        });
    }, [enabled, socket, client, userId, role, assignment, sessionId, token]);

    const feed = binding?.feed;
    const visible = enabled && binding?.socket === socket && feed.current()
        && feed.key[1] === userId && feed.key[2] === sessionId && feed.key[3] === role
        && (!assignment || assignment === feed.key[4]);

    return (
        <MessageContext.Provider value={visible ? feed : null}>
            {children}
        </MessageContext.Provider>
    );
}

export const useMessages = () => useContext(MessageContext);
