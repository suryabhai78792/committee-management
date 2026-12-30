import {useEffect,useLayoutEffect,useState} from 'react';
import {Check,WifiOff,LockKeyhole} from 'lucide-react';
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
            if(!navigator.onLine)return offline();
            if(!lost)return;
            cancel();
            // A failed API request alone says nothing about device connectivity.
            set('');
            const request=controller=new AbortController();
            const timeout=setTimeout(()=>request.abort(),5000);
            try{
                const res=await fetch(api.defaults.baseURL+'/health',{cache:'no-store',signal:request.signal});
                if(!res.ok||(await res.json()).status!=='ok')throw Error();
                if(request!==controller||request.signal.aborted||!navigator.onLine)return;
                lost=false;
                delay=1500;
                set('back');
                dispatchEvent(new Event('committee:connected'));
                hide=setTimeout(()=>{
                    set('leaving');
                    finish=setTimeout(()=>set(''),220);
                },3000);
            }catch{
                if(controller===request&&navigator.onLine){
                    retry=setTimeout(probe,delay);
                    delay=Math.min(60000,delay*2);
                }
            }finally{clearTimeout(timeout)}
        }
        addEventListener('offline',offline);
        addEventListener('online',probe);
        return ()=>{
            cancel();
            controller=null;
            removeEventListener('offline',offline);
            removeEventListener('online',probe);
        };
    },[]);
    useLayoutEffect(()=>connectionIcons(Boolean(state)),[state]);
    if(!state)return null;
    return <div className={'connection '+state} role="status">
        {state==='down'?<><WifiOff size={16}/>Could not connect to internet</>:<><Check size={16}/>We are back...</>}
    </div>;
}

export function ProgressLine(){
    const active=useIsFetching({queryKey:['page']})>0;
    const [visible,show]=useState(false);
    useEffect(()=>{
        if(!active){show(false);return}
        const timer=setTimeout(()=>show(true),100);
        return ()=>clearTimeout(timer);
    },[active]);
    return active&&visible?<div className="sync-line" role="progressbar" aria-label="Updating"/>:null;
}

export function LockedShell({unlock,leave}){
    const [entry,open]=useState(false);
    return <main className="locked-shell">
        <div aria-hidden="true" inert="">
            <div className="lock-brand"><LockKeyhole/> Committee Management</div>
            {['Dashboard','Next installment','History'].map(title=>
                <div className="card stack" key={title}><b>{title}</b><span>••••••</span></div>)}
        </div>
        <section className="login-card stack" role="dialog" aria-modal="true" aria-label="Unlock Committee">
            <h2>Unlock Committee</h2>
            {entry?<><SecurityForm title="Unlock" fields={[[ 'pin','M-PIN','pin']]} submit={v=>unlock(v.pin)}/>
                <button onClick={leave}>Forgot M-PIN? Sign in again</button></>:
                <><p>Enter M-PIN to Unlock Committee App</p><button autoFocus className="use-pin" onClick={()=>open(true)}>USE M-PIN</button></>}
        </section>
    </main>;
}
