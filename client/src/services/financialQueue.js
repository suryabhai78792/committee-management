import {useLayoutEffect,useRef,useState} from 'react';
import api from './api';
import {writable as connected,connected as reachable} from './connectivity';
import {currentToken,seal,unseal,within,storageGuard} from '../universal-auth/vault';
import {financialOutbox,terminal,accepted,operationName} from './financialOutbox';

let database;
function storage(){
    return database??=new Promise((resolve,reject)=>{
        const request=indexedDB.open('committee-payments',1);
        request.onupgradeneeded=()=>request.result.createObjectStore('outbox');
        request.onsuccess=()=>resolve(request.result);
        request.onerror=()=>{database=null;reject(request.error)};
    });
}

async function change(key,fn,current){
    const allowed=storageGuard(current);
    if(!allowed())throw Error('Storage authorization changed');
    const db=await storage();
    if(!allowed())throw Error('Storage authorization changed');
    return new Promise((resolve,reject)=>{
        const tx=db.transaction('outbox','readwrite',{durability:'strict'});
        const store=tx.objectStore('outbox'),read=store.get(key);
        let value;
        read.onsuccess=()=>{
            within(store,async()=>{
                const item=await unseal(read.result,key);
                const row=item&&!item.state?{...item,state:'pending'}:item;
                value=fn?fn(row):row;
                if(fn&&value)return seal(value,key);
                if(read.result&&!read.result.vault&&value!==null)
                    return seal(item,key);
            },encoded=>{
                if(fn&&value===null)store.delete(key);
                else if(encoded)store.put(encoded,key);
            },allowed);
        };
        tx.oncomplete=()=>allowed()
            ? resolve(value)
            : reject(Error('Storage authorization changed'));
        tx.onabort=()=>reject(tx.error||Error('Financial storage unavailable'));
    });
}

async function fingerprint(path,body){
    const bytes=new TextEncoder().encode(JSON.stringify([path,Object.entries(body).sort(([a],[b])=>a.localeCompare(b))]));
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
}

const messages={pending:'Payment pending confirmation',processing:'Processing · pending confirmation',
    confirmed:'Confirmed',failed:'Payment failed. Review the record before submitting again.'};

export function useFinancialQueue(scope,confirmed){
    const [,user,role,session,committee,ticket]=scope;
    const key=[user,role,committee].join(':');
    const identity=JSON.stringify(scope);
    const active=useRef(null);
    const [view,show]=useState({});
    useLayoutEffect(()=>{
        if(!user||!session||!committee)return;
        let live=true,seen,timer;
        const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('committee-financial-events'):null;
        const current=()=>{
            if(!live || session!==localStorage.getItem('committee_session_id') ||
                committee!==api.defaults.headers.common['X-Committee-Id'])return false;
            return !!currentToken();
        };
        const config={headers:{'X-Committee-Id':committee},financialSession:session,financialGuard:current};
        function display(row,warning=''){
            if(!current())return;
            show({identity,row,warning});
            if(row?.state==='confirmed' && seen!==row.id){
                seen=row.id;
                confirmed.current?.(row);
            }
        }
        function notify(row){
            display(row);
            if(live)channel?.postMessage('refresh');
        }
        const read=()=>change(key,undefined,current);
        const update=fn=>change(key,fn,current);
        const queue=financialOutbox({
            role,current,read,update,notify,online:connected,canInspect:reachable,
            lock:fn=>navigator.locks?navigator.locks.request('financial:'+key,fn):fn(),
            async lookup(path){
                const {status,data}=await api.get(path,{...config,validateStatus:n=>n===200||n===404});
                if(status===404 && data?.confirmed===false)return false;
                if(status===200 && (path.startsWith('/corrections/')?accepted('/corrections',data):data?.confirmed===true))return true;
                throw Error('Cannot verify operation');
            },
            async post(item){
                return (await api.post(item.path,{...item.body,operationId:item.id},config)).data;
            }
        });
        async function refresh(inspect=false){
            try{
                const item=await read();
                if(!current())return;
                display(item);
                if(!inspect||!item||terminal(item)||!connected())return;
                // Reconnection can inspect an interrupted write, never originate one.
                await queue.inspect(item.id);
            }catch{
                const item=await read().catch(()=>null);
                display(item,'Confirmation unavailable. Check again before retrying.');
            }
        }
        const recover=()=>void refresh(true);
        const reconnect=event=>{if(!event.detail?.refreshed)void refresh(true)};
        const synchronize=event=>{
            event.detail.push((async()=>{
                if(!current()||!reachable())throw Error('Financial context unavailable');
                const item=await read();
                if(item&&!terminal(item))await queue.inspect(item.id);
                if(!current()||!reachable())throw Error('Financial context changed');
            })());
        };
        const controller={
            identity,
            inspect:()=>refresh(true),
            async submit(path,input){
                if(!connected())throw Error('Reconnect before submitting');
                const started=Date.now();
                const {operationId,...body}=input;
                const id=operationId||crypto.randomUUID();
                try{
                    const digest=await fingerprint(path,body);
                    if(!connected())throw Error('Reconnect before submitting');
                    return await queue.submit({id,path,body,started,fingerprint:digest});
                }catch(error){
                    if(current()){
                        await refresh();
                        clearTimeout(timer);
                        if(navigator.onLine)timer=setTimeout(recover,800);
                    }
                    throw error;
                }
            },
            async retry(id){
                if(!connected())return;
                try{await queue.retry(id)}
                catch{await refresh(true)}
            },
            async dismiss(id){
                if(!current())return;
                if(await update(row=>row?.id===id&&terminal(row)?null:undefined)===null)notify(null);
            }
        };
        active.current=controller;
        if(channel)channel.onmessage=()=>void refresh();
        recover();
        window.addEventListener('committee:sync',synchronize);
        window.addEventListener('committee:connected',reconnect);
        window.addEventListener('pageshow',recover);
        window.addEventListener('focus',recover);
        return ()=>{
            live=false;
            active.current=null;
            clearTimeout(timer);
            channel?.close();
            window.removeEventListener('committee:sync',synchronize);
            window.removeEventListener('committee:connected',reconnect);
            window.removeEventListener('pageshow',recover);
            window.removeEventListener('focus',recover);
        };
    },[confirmed,key,session,ticket]);
    const {row,warning}=view.identity===identity?view:{};
    const invoke=async(method,...args)=>{
        if(active.current?.identity!==identity)throw Error('Session changed');
        return active.current[method](...args);
    };
    return {row,warning,message:warning||messages[row?.state]||'',name:row&&operationName(row.path),
        submit:(...args)=>invoke('submit',...args),inspect:()=>invoke('inspect'),
        retry:()=>invoke('retry',row.id),dismiss:()=>invoke('dismiss',row.id)};
}
