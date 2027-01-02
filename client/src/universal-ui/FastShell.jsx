import {useEffect,useLayoutEffect,useState} from 'react';
import {Check,AlertCircle} from 'lucide-react';
import {monitor,connected,connectionEpoch,verifiedOnline} from '../services/connectivity';
import {currentToken} from '../universal-auth/vault';
import {useIsFetching} from '@tanstack/react-query';
import {SecurityForm} from '../universal-auth/Security';
import {connectionIcons} from './nativeBridge';
import api from '../services/api';
import './fast.css';

export function Connection(){
    const [state,set]=useState(navigator.onLine?'':'down');
    useEffect(()=>{
        let lost=!navigator.onLine,controller,retry,hide,finish,delay=1500;
        function cancel(){
            controller?.abort();
            controller=null;
            clearTimeout(retry);
            clearTimeout(hide);
            clearTimeout(finish);
        }
        function offline(){
            cancel();
            lost=true;
            set('down');
        }
        async function probe(){
            if(!connected())return offline();
            if(!lost)return;
            cancel();
            // A failed API request alone says nothing about device connectivity.
            set('back');
            const request=controller=new AbortController();
            const ticket=connectionEpoch();
            let timeout=setTimeout(()=>request.abort(),5000);
            try{
                const res=await fetch(api.defaults.baseURL+'/health',{cache:'no-store',signal:request.signal});
                if(!res.ok||(await res.json()).status!=='ok')throw Error();
                if(request!==controller||!connected())return;
                if(request.signal.aborted)throw Error();
                const id=api.defaults.headers.common['X-Committee-Id'],token=currentToken();
                if(token&&!id)await api.get('/auth/me',{signal:request.signal});
                if(token&&id){
                    const {data}=await api.get('/committee',{signal:request.signal,headers:{'X-Committee-Id':id}});
                    if(data?.committee?._id!==id||api.defaults.headers.common['X-Committee-Id']!==id||
                        currentToken()!==token)throw Error();
                }
                clearTimeout(timeout);
                const sync=[];
                sync.commits=[];
                dispatchEvent(new CustomEvent('committee:sync',{detail:sync}));
                await Promise.race([Promise.all(sync),new Promise((_,reject)=>{
                    timeout=setTimeout(()=>reject(Error('Reconciliation timed out')),20000);
                })]);
                if(request!==controller||!connected())return;
                if(request.signal.aborted||currentToken()!==token||
                    api.defaults.headers.common['X-Committee-Id']!==id||!verifiedOnline(ticket))throw Error();
                for(const commit of sync.commits)commit();
                lost=false;
                delay=1500;
                set('back');
                dispatchEvent(new CustomEvent('committee:connected',{detail:{refreshed:true}}));
                dispatchEvent(new Event('committee:list'));
                hide=setTimeout(()=>{
                    set('leaving');
                    finish=setTimeout(()=>set(''),220);
                },3000);
            }catch(error){
                if(controller===request&&[401,403].includes(error.response?.status)){
                    dispatchEvent(new Event('committee:access-denied'));
                }
                if(controller===request&&connected()){
                    set('down');
                    retry=setTimeout(probe,delay);
                    delay=Math.min(60000,delay*2);
                }
            }finally{clearTimeout(timeout)}
        }
        const stop=monitor(online=>online?probe():offline());
        return ()=>{
            cancel();
            controller=null;
            stop();
        };
    },[]);
    return <ConnectionBanner state={state}/>;
}

export function ConnectionBanner({state}){
    useLayoutEffect(()=>connectionIcons(Boolean(state)),[state]);
    if(!state)return null;
    return <div className={'connection '+state} role="status">
        {state==='down'?<><AlertCircle size={24}/>Could not connect to internet</>:<><Check size={24}/>We are back...</>}
    </div>;
}

export function ProgressLine({busy=false}){
    const active=useIsFetching({queryKey:['page'],predicate:q=>q.isActive()})>0||busy;
    const [visible,show]=useState(false);
    useEffect(()=>{
        if(!active){show(false);return}
        const timer=setTimeout(()=>show(true),100);
        return ()=>clearTimeout(timer);
    },[active]);
    return active&&visible?<div className="sync-line" role="progressbar" aria-label="Updating"/>:null;
}

export function LockedShell({unlock,leave,children,unavailable}){
    const [entry,open]=useState(false);
    return <main className="locked-shell">
        {children}
        <section className={'login-card stack'+(entry?'':' compact-lock')} role="dialog" aria-modal="true" aria-label="Unlock Committee">
            <h2>Unlock Committee</h2>
            {unavailable?unavailable:entry?<><SecurityForm title="Unlock" fields={[[ 'pin','M-PIN','pin']]} submit={v=>unlock(v.pin)}/>
                <button className="pin-recovery" onClick={leave}>Forgot M-PIN? Sign in again</button></>:
                <><p>Enter M-PIN to Unlock Committee App</p><button className="use-pin" onClick={()=>open(true)}>USE M-PIN</button></>}
        </section>
    </main>;
}
