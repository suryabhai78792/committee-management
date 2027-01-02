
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
import {LockedShell} from '../universal-ui/FastShell';
import {preparePageStore} from '../services/pageVault';
import {Startup} from '../components/Layout';
import {connected} from '../services/connectivity';
import {purgePages} from '../services/pageVault';
import { validateLogin } from '../utils/loginFeedback.js';

import {
  getDeviceId,
  getDeviceName
} from '../utils/device';

const AuthContext = createContext(null);

import {credentials,currentToken} from '../universal-auth/vault';
import {PinSetup,LinkAction} from '../universal-auth/Security';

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
        purgePages();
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
                const role=e.response.data?.role;
                reset({locked:true,role:['Admin','Member'].includes(role)?role:undefined});
                if(typeof pin==='string')throw e;
            }else if(e.response?.status===401)clearAuth();
            else if(typeof pin==='string')throw e;
            else if(localStorage.getItem(sid))reset({locked:true});
            else reset({authError:'Connect to verify this session.'});
        }
    },[install,reset,clearAuth]);
    const lock=useCallback(()=>{
        const token=currentToken();
        if(token)void fetch(api.defaults.baseURL+'/auth/pulse',{method:'POST',keepalive:true,
            headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{"state":"lock"}'}).catch(()=>{});
        localStorage.setItem('ua_lock',crypto.randomUUID());
        reset(previous=>({locked:true,role:previous.user?.role}));
    },[reset]);
    useEffect(()=>{
        if(!link)preparePageStore();
        if(!link)void restoreSession();
        const changed=e=>{
            if(e.key==='ua_lock'){reset({locked:true});return}
            if(e.key!==sid&&e.key!==null)return;
            reset({loading:true});
            if(localStorage.getItem(sid))void restoreSession();else clearAuth();
        };
        const invalid=()=>{reset({loading:true});void restoreSession()};
        addEventListener('storage',changed);
        addEventListener('committee:access-denied',clearAuth);
        addEventListener('committee:unauthorized',invalid);
        return ()=>{removeEventListener('committee:access-denied',clearAuth);removeEventListener('storage',changed);removeEventListener('committee:unauthorized',invalid)};
    },[clearAuth,restoreSession,reset]);
    useEffect(()=>{
        if(!state.token||state.enroll)return;
        const timer=setInterval(()=>{if(!document.hidden&&connected())void restoreSession()},12*60000);
        return ()=>clearInterval(timer);
    },[state.token,state.enroll,restoreSession]);
    useEffect(()=>{
        if(!state.pinSet)return;
        const controller=new AbortController();
        const {signal}=controller;
        // A hidden page is not evidence that the operating system locked.
        const expires=Date.parse(state.expiresAt);
        const check=()=>{if(!Number.isFinite(expires)||Date.now()>=expires)lock()};
        const timeout=setTimeout(check,Math.max(0,expires-Date.now()));
        document.addEventListener('visibilitychange',check,{signal});
        addEventListener('pageshow',check,{signal});
        if('IdleDetector' in window && navigator.permissions){
            navigator.permissions.query({name:'idle-detection'}).then(permission=>{
                if(signal.aborted||permission.state!=='granted')return;
                const detector=new IdleDetector();
                detector.addEventListener('change',()=>{
                    if(detector.screenState==='locked')lock();
                },{signal});
                return detector.start({threshold:60000,signal});
            }).catch(()=>{}); // Unsupported platform or permission unavailable.
        }
        return ()=>{clearTimeout(timeout);controller.abort()};
    },[state.pinSet,state.expiresAt,lock]);
    async function login(values){
        const ticket=++version.current;
        const data=await serial(()=>post('/auth/login',{...values,deviceId:getDeviceId(),deviceName:getDeviceName()}));
        if(ticket!==version.current)throw Error('Superseded login');
        validateLogin(data,values.role);
        client.clear();install(data);
    }
    async function switchRole(role){
        const ticket=++version.current;
        const data=await serial(()=>post('/auth/roles',{role}));
        if(ticket!==version.current)return;
        validateLogin(data,role);
        client.clear();
        install(data);
        localStorage.setItem('ua_lock',crypto.randomUUID());
        history.replaceState(null,'','/');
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
    if(state.locked||(state.loading&&localStorage.getItem(sid)))return <LockedShell unlock={restoreSession} leave={clearAuth}><Startup role={state.role} busy={!!state.loading}/></LockedShell>;
    if(state.loading)return <Startup/>;
    if(state.enroll)return <main className="login-wrap"><section className="login-card stack">
        <h2>Set up App Lock</h2>
        {state.enroll&&state.user?.globalId&&<p>Enter your existing global MPIN or create one on first setup. Forgot Password resets your MPIN.</p>}
        <PinSetup save={savePin}/>
        <button onClick={clearAuth}>Forgot M-PIN? Sign in again</button>
    </section></main>;
    return <AuthContext.Provider key={state.user?.role} value={{...state,login,logout,clearAuth,restoreSession,savePin,lock,switchRole}}>{children}</AuthContext.Provider>;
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
