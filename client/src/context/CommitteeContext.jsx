import {Label,useText} from '../components/Language';
import {createContext,useContext,useEffect,useRef,useState} from 'react';
import {useAuth,MembershipScope} from './AuthContext';
import {CreateCommittee} from '../pages/More';
import Invitations from '../universal-auth/Invitations';
import {ProfileSecurity} from '../universal-auth/Security';
import {Startup} from '../components/Layout';
import api from '../services/api';
import {useQueryClient} from '@tanstack/react-query';
import {pageOptions} from '../services/queryKeys';

const Context = createContext(null);
export const useCommittee = () => useContext(Context);

export function CommitteeProvider({children}) {
    const {user,sessionId,loading,authError} = useAuth();
    if (!user || !sessionId || loading || authError) return children;
    const hint = ['selection',user.id,user.role,sessionId].join(':');
    return <Selection key={hint} hint={hint}>{children}</Selection>;
}

export function PendingHome(){
    return <Startup role={useAuth().user?.role}/>;
}

function Selection({hint,children}) {
    const auth=useAuth();
    const {user,sessionId,logout,restoreSession}=auth;
    const queries=useQueryClient();
    const [list,setList] = useState(null);
    const [quota,setQuota] = useState(null);
    const [active,setActive] = useState(null);
    const [error,setError] = useState('');
    const version = useRef(0);
    const request = useRef(0);

    const text=useText();
    const profile = useRef(null);
    const committed = useRef(null);
    const timer = useRef(null);
    const controller = useRef(null);
    function lock(ticket) {
        if (ticket !== version.current) return;
        clearTimeout(timer.current);
        ++version.current;
        committed.current=null;
        sessionStorage.removeItem(hint);
        delete api.defaults.headers.common['X-Committee-Id'];
        setActive(null);
        setError('Committee access changed. Verify access again.');
        void refresh(active?.id);
    }
    function failed(ticket,restoring) {
        if (ticket !== version.current) return;
        if (!restoring && committed.current) return void choose(committed.current,true);
        ++version.current;
        setActive(null);
        committed.current=null;
        delete api.defaults.headers.common['X-Committee-Id'];
        setError('Committee unavailable. Please select again.');
    }
    function confirm(ticket,id) {
        if (ticket !== version.current) return;
        clearTimeout(timer.current);
        if(!committed.current&&location.pathname==='/'){
            // socket:ready has verified the actual local membership. Start the
            // exact Home query before mounting secondary observers.
            const member=list?.find(row=>row._id===id)?.membershipId;
            const scope=['page',member||user.id,user.role,sessionId,id,ticket];
            void queries.prefetchQuery(pageOptions(scope,'/summary'));
        }
        committed.current = id;
        sessionStorage.setItem(hint,id);
        setActive(a=>({...a,confirmed:true}));
    }
    async function choose(id,restoring=false,prepared) {
        clearTimeout(timer.current);
        controller.current?.abort();
        controller.current = new AbortController();
        const ticket = ++version.current;
        delete api.defaults.headers.common['X-Committee-Id'];
        setError('');
        setActive(null);
        try {
            const response = await (prepared||api.get('/committee',{signal:controller.current.signal,headers:{'X-Committee-Id':id}}));
            if (ticket !== version.current) return;
            if (!response) throw Error('Committee unavailable');
            const {data}=response;
            if (data.committee._id !== id) throw Error();
            api.defaults.headers.common['X-Committee-Id'] = id;

            setActive({id,ticket,restoring,verifiedCommittee:data});
        } catch {
            failed(ticket,restoring);
        }
    }
    useEffect(()=>{
        if (!active || active.confirmed) return;
        // Hidden tabs deliberately suspend sockets. Only count visible connection time.
        function arm() {
            clearTimeout(timer.current);
            if (!document.hidden) timer.current=setTimeout(()=>failed(active.ticket,active.restoring),10000);
        }
        arm();
        document.addEventListener('visibilitychange',arm);
        return ()=>{
            clearTimeout(timer.current);
            document.removeEventListener('visibilitychange',arm);
        };
    },[active]);
    useEffect(()=>{
        if (!active?.confirmed) return;
        const guard = api.interceptors.response.use(undefined,e=>{
            if (e.response?.status===403 && e.response.data?.message==='Committee unavailable' &&
                e.config.headers.get('X-Committee-Id')===active.id) lock(active.ticket);
            return Promise.reject(e);
        });
        return ()=>api.interceptors.response.eject(guard);
    },[active]);
    async function refresh(previousId) {
        const n = ++request.current;
        const saved = sessionStorage.getItem(hint);
        // Never publish the parallel read before the authorized list confirms this selection.
        const prepared=n===1 && /^[a-f\d]{24}$/i.test(saved||'')
            ? api.get('/committee',{headers:{'X-Committee-Id':saved}}).catch(()=>null)
            : null;
        try {
            const {data:{committees,quota,initial}} = await api.get('/committees',
                !saved&&n===1?{params:{initial:1}}:undefined);
            if (n !== request.current) return;
            setQuota(quota);
            setList(committees);

            if (saved && !committees.some(c=>c._id===saved)) {
                committed.current=null;
                clearTimeout(timer.current);
                sessionStorage.removeItem(hint);
                delete api.defaults.headers.common['X-Committee-Id'];
                ++version.current;
                setActive(null);
                setError('Previous committee unavailable.');
                // A reassigned Member can only enter the sole server-authorized committee.
                // Reconfirm through /committee and the socket before displaying any data.
                if(user.role==='Member' && committees.length===1)void restoreSession();
            } else if (typeof previousId==='string' && user.role==='Member' && !committed.current &&
                committees.length===1 && committees[0]._id!==previousId) {
                // Refresh the Member assignment used by the message cache as well as the picker.
                void restoreSession();
            } else if (!committed.current && (saved || committees.length>0)) {
                const selected=saved||committees[0]._id;
                const bootstrap=!saved&&initial?{data:{committee:initial}}:null;
                void choose(selected,false,prepared||bootstrap);
            } else if (!committees.length) {
                setError('');
            }
        } catch {
            if (n === request.current) {
                setQuota(null);
                setError('Cannot verify committees.');
            }
        }
    }
    useEffect(()=>{
        void refresh();
        window.addEventListener('committee:list',refresh);
        return ()=>{
            clearTimeout(timer.current);
            controller.current?.abort();
            ++request.current;
            ++version.current;
            delete api.defaults.headers.common['X-Committee-Id'];
            window.removeEventListener('committee:list',refresh);
        };
    },[]);
    const picker = <select aria-label="Committee" style={{maxWidth:'100%'}} value={active?.id || ''} onChange={e=>choose(e.target.value)}>
        <option value="" disabled>{text('Select committee')}</option>
        {list?.map(c=><option key={c._id} value={c._id}>{c.name}</option>)}
    </select>;
    if (!active && !error && (!list || list.length)) return <PendingHome/>;
    if (!active) return <main className="card stack">
        <h2>{list?.length ? 'Select committee' : 'Home'}</h2>
        {list?.length ? picker : list && (user.role==='Admin' ? <CreateCommittee list={list} quota={quota} refresh={refresh}/> : <Label en="No committee available"/>)}
        {list?.length===0&&<><ProfileSecurity auth={auth} api={api}/>{user.globalId&&<Invitations/>}</>}
        {error && <p role="alert"><Label en={error}/></p>}
        <button onClick={()=>{void refresh()}}><Label en="Retry"/></button>
        <button onClick={logout}><Label en="Logout"/></button>
    </main>;
    return <Context.Provider key={active.ticket} value={{...active,profile,list,picker,quota,refresh,lock:()=>lock(active.ticket),confirm:()=>confirm(active.ticket,active.id)}}>
        <MembershipScope membershipId={list?.find(c=>c._id===active.id)?.membershipId} committee={active.id}>{children}</MembershipScope>
    </Context.Provider>;
}
