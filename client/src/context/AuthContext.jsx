
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef
} from 'react';

import { useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { validateLogin } from '../utils/loginFeedback.js';

import {
  getDeviceId,
  getDeviceName
} from '../utils/device';

const AuthContext = createContext(null);

import {credentials,currentToken} from '../universal-auth/vault';
import {SecurityForm,PinSetup,LinkAction} from '../universal-auth/Security';

const sid='committee_session_id';
const serial=fn=>navigator.locks?navigator.locks.request('ua-session',fn):fn();
const post=(path,body)=>api.post(path,body).then(r=>r.data);
const link=location.hash.startsWith('#auth=')?location.hash.slice(6):'';
if(link)history.replaceState(null,'',location.pathname);
for(const old of ['committee_token','committee_user','committee_session_expiry'])localStorage.removeItem(old);

export function AuthProvider({children}){
    const client=useQueryClient(),version=useRef(0);
    const [state,set]=useState({loading:true});
    const reset=useCallback((next={})=>{
        version.current++;
        credentials(null);
        void client.cancelQueries();
        client.clear();
        set(next);
    },[client]);
    const clearAuth=useCallback(()=>{
        localStorage.removeItem(sid);
        for(const k of Object.keys(sessionStorage))if(k.startsWith('selection:'))sessionStorage.removeItem(k);
        reset();
    },[reset]);
    const install=useCallback(data=>{
        validateLogin(data,data.user.role);
        credentials(data);
        localStorage.setItem(sid,data.sessionId);
        const {storageKey,...view}=data;
        set({...view,accountId:data.user.id,loading:false});
    },[]);
    const restoreSession=useCallback(async pin=>{
        const ticket=++version.current;
        try{
            const result=await serial(()=>post('/auth/renew',typeof pin==='string'?{pin}:{}));
            if(ticket===version.current)install(result);
        }catch(e){
            if(ticket!==version.current)return;
            if(e.response?.status===423){
                reset({locked:true});
                if(typeof pin==='string')throw e;
            }else if(e.response?.status===401)clearAuth();
            else reset({authError:'Connect to verify this session.'});
        }
    },[install,reset,clearAuth]);
    const lock=useCallback(()=>{
        const token=currentToken();
        if(token)void fetch(api.defaults.baseURL+'/auth/pulse',{method:'POST',keepalive:true,
            headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{"state":"lock"}'}).catch(()=>{});
        localStorage.setItem('ua_lock',crypto.randomUUID());
        reset({locked:true});
    },[reset]);
    useEffect(()=>{
        if(!link)void restoreSession();
        const changed=e=>{
            if(e.key==='ua_lock'){reset({locked:true});return}
            if(e.key!==sid&&e.key!==null)return;
            reset({loading:true});
            if(localStorage.getItem(sid))void restoreSession();else clearAuth();
        };
        const invalid=()=>{reset({loading:true});void restoreSession()};
        addEventListener('storage',changed);
        addEventListener('committee:unauthorized',invalid);
        return ()=>{removeEventListener('storage',changed);removeEventListener('committee:unauthorized',invalid)};
    },[clearAuth,restoreSession,reset]);
    useEffect(()=>{
        if(!state.token||state.enroll)return;
        const timer=setInterval(()=>{if(!document.hidden&&navigator.onLine)void restoreSession()},12*60000);
        return ()=>clearInterval(timer);
    },[state.token,state.enroll,restoreSession]);
    useEffect(()=>{
        if(!state.pinSet)return;
        let last=Date.now(),hidden=document.hidden?last:0,sent=0;
        const pulse=value=>void post('/auth/pulse',{state:value}).catch(()=>{if(currentToken())lock()});
        function check(){
            const now=Date.now();
            if(now-last>=300000||(hidden&&now-hidden>=60000)){lock();return false}
            return true;
        }
        function activity(e){
            if(!e.isTrusted||!check()||document.hidden)return;
            last=Date.now();
            if(last-sent>15000){sent=last;pulse('active')}
        }
        function visibility(){
            if(document.hidden){hidden=Date.now();pulse('background')}
            else if(check()){hidden=0;pulse('active')}
        }
        const events=['pointerdown','keydown','wheel','touchmove','input'];
        events.forEach(k=>addEventListener(k,activity,true));
        document.addEventListener('visibilitychange',visibility);
        addEventListener('offline',lock);
        addEventListener('pagehide',lock);
        const timer=setInterval(check,1000);
        return ()=>{
            events.forEach(k=>removeEventListener(k,activity,true));
            document.removeEventListener('visibilitychange',visibility);
            removeEventListener('offline',lock);removeEventListener('pagehide',lock);clearInterval(timer);
        };
    },[state.pinSet,lock]);
    async function login(values){
        const ticket=++version.current;
        const data=await serial(()=>post('/auth/login',{...values,deviceId:getDeviceId(),deviceName:getDeviceName()}));
        if(ticket!==version.current)throw Error('Superseded login');
        validateLogin(data,values.role);
        client.clear();install(data);
    }
    async function savePin(values){
        const result=await serial(()=>post('/auth/pin',values));
        install(result);
        localStorage.setItem('ua_lock',crypto.randomUUID());
    }
    async function logout(){
        try{await post('/auth/logout',{})}finally{clearAuth()}
    }
    if(link)return <LinkAction link={link} post={post} leave={()=>location.replace('/login')}/>;
    if(state.locked||state.enroll)return <main className="login-wrap"><section className="login-card stack">
        <h2>{state.enroll?'Set up App Lock':'App locked'}</h2>
        {state.enroll?<PinSetup save={savePin}/>:<SecurityForm title="Unlock" fields={[[ 'pin','M-PIN','pin']]} submit={v=>restoreSession(v.pin)}/>}
        <button onClick={clearAuth}>Forgot M-PIN? Sign in again</button>
    </section></main>;
    return <AuthContext.Provider value={{...state,login,logout,clearAuth,restoreSession,savePin,lock}}>{children}</AuthContext.Provider>;
}


export const useAuth = () => useContext(AuthContext);

// Keep the login/session above committee selection. Descendants see only
// the verified local membership for query keys, messages, votes and outboxes.
export function MembershipScope({membershipId,committee,children}){
  const auth=useAuth();
  if(auth.user.role!=='Member'||!membershipId)return children;
  return <AuthContext.Provider value={{...auth,user:{...auth.user,id:membershipId,committee}}}>
    {children}
  </AuthContext.Provider>;
}
