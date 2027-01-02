import {useLayoutEffect,useRef} from 'react';
import {useSocket} from '../context/SocketContext';
import api from './api';
import {connected} from './connectivity';

import {invalidatePages,acceptChange,resourceFor} from './pageChanges';

export function useSynchronization(client,scope) {
    const {socket}=useSocket();
    const identity=JSON.stringify(scope);
    const confirmed=useRef(null);
    useLayoutEffect(()=>{
        if (!scope[4]) return;
        let live=true, timer, running=false;
        const seen=new Set(), pending=new Set();
        async function flush() {
            if (!live || running || !connected()) return;
            running=true;
            try {
                while (live && connected() && pending.size) {
                    const batch=Array.from(pending).slice(0,2);
                    await Promise.all(batch.map(async q=>{
                        pending.delete(q);
                        if (!q.isActive() || !q.state.isInvalidated || q.state.fetchStatus!=='idle') return;
                        try { await q.fetch(); }
                        catch (e) {
                            if (live && !pending.has(q) && q.isActive() && connected() && (!e.response || e.response.status>=500))
                                await q.fetch().catch(()=>{});
                        }
                    }));
                }
            } finally {running=false}
        }
        function mark(event) {
            if (!live) return;
            if (event && !acceptChange(seen,event,scope[4])) return;
            if (!event || event.resource==='committee') window.dispatchEvent(new Event('committee:list'));
            invalidatePages(client,scope,event,pending);
            if (!timer) timer=setTimeout(()=>{timer=null;void flush()},60);
        }
        const reconnect=data=>{if(data?.committeeId===scope[4] && data.userId===scope[1] && data.role===scope[2])mark()};
        const hint=data=>{if(data)mark(data)};
        const recover=()=>{if(!document.hidden)mark()};
        const legacyRecovery=event=>{if(!event.detail?.refreshed)recover()};
        window.addEventListener('committee:connected',legacyRecovery);
        const synchronize=event=>{
            client.invalidateQueries({queryKey:scope,type:'inactive',refetchType:'none'});
            const home=q=>q.queryKey[6]==='/summary'&&!Object.keys(q.queryKey[7]||{}).length;
            event.detail.push(client.refetchQueries({queryKey:scope,predicate:q=>q.isActive()||home(q)},
                {throwOnError:true,cancelRefetch:false}).then(()=>{
                if(!live||client.getQueryCache().findAll({queryKey:scope,predicate:q=>q.isActive()||home(q)})
                    .some(q=>q.state.fetchStatus==='paused'||q.state.status==='error'))throw Error();
                const stamp=client.getQueryData([...scope,'/summary',{}])?.syncAsOf;
                if(!Number.isFinite(Date.parse(stamp)))throw Error('Missing financial checkpoint');
                event.detail.commits.push(()=>{
                    if(live)client.setQueryData(['financial-sync',...scope],stamp);
                });
            }));
        };
        window.addEventListener('committee:sync',synchronize);
        document.addEventListener('visibilitychange',recover);
        socket?.on('data:changed',hint);
        socket?.on('socket:ready',reconnect);
        confirmed.current=row=>mark({committeeId:scope[4],eventId:'confirmed:'+row.id,resource:resourceFor(row.path,true)});
        const interceptor=api.interceptors.response.use(response=>{
            const {headers,method,url}=response.config;
            if (method!=='get' && !['/members/lookup','/members/send','/members/cancel','/members/status'].includes(url) && url!=='/corrections/preview' && headers.get('X-Committee-Id')===scope[4]) {
                const resource=resourceFor(url,response.data?.state==='APPLIED');
                mark({committeeId:scope[4],resource,
                    eventId:response.headers['x-change-id'] || crypto.randomUUID()});
            }
            return response;
        });
        return ()=>{
            live=false;
            window.removeEventListener('committee:sync',synchronize);
            window.removeEventListener('committee:connected',legacyRecovery);
            document.removeEventListener('visibilitychange',recover);
            clearTimeout(timer);
            pending.clear();
            confirmed.current=null;
            socket?.off('data:changed',hint);
            socket?.off('socket:ready',reconnect);
            api.interceptors.response.eject(interceptor);
        };
    },[client,identity,socket]);
    return confirmed;
}
