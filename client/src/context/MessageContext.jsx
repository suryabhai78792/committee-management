import {useCommittee} from './CommitteeContext';
import {currentToken} from '../universal-auth/vault';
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
    const selection = useCommittee();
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
            authorized: () => currentToken() === token
                && localStorage.getItem('committee_session_id') === sessionId,
            initial: ready ? { userId, role, committeeId } : null,
            publish: feed => setBinding(feed ? { socket, feed } : null)
        });
    }, [enabled, socket, client, userId, role, assignment, sessionId, token]);

    // Inactive scopes share C04 leases and idempotency keys, never the visible feed.
    useLayoutEffect(()=>{
        if (!ready || !selection?.confirmed || role !== 'Admin') return;
        let live = true;
        const authorized = () => live && currentToken()===token &&
            localStorage.getItem('committee_session_id')===sessionId;
        const workers = selection.list.filter(c=>c._id!==committeeId).map(({_id:id})=>{
            let denied = false;
            const current = () => authorized() && !denied;
            const worker = createOutbox({
                userId,committeeId:id,current,coordinator:createRetry,
                async send(row,allowed) {
                    if (!current() || !allowed()) return false;
                    try {
                        const {data} = await api.post('/messages',{...row,committeeId:id},{
                            headers:{'X-Committee-Id':id},
                            transformRequest:[...api.defaults.transformRequest,function(body,headers){
                                if (!allowed() || !current() || headers.get('Authorization')!=='Bearer '+token)
                                    throw Error('Session changed');
                                return body;
                            }]
                        });
                        const m=data.message;
                        if (!current() || m?.committee!==id || m.sender?._id!==userId ||
                            m.clientMessageId!==row.clientMessageId || m.replyTo!==row.replyTo ||
                            (!data.replay && m.body!==row.body)) return false;
                        await worker.reconcile([{...m,body:row.body}]);
                        return true;
                    } catch (e) {
                        if ([401,403].includes(e.response?.status)) denied=true;
                        throw e;
                    }
                }
            });
            worker.restored.then(()=>worker.wake());
            return worker;
        });
        return ()=>{live=false;workers.forEach(w=>w.dispose())};
    },[selection?.list,selection?.confirmed,ready,userId,sessionId,token,role,committeeId]);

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
