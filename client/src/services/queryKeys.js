import {useSynchronization} from './querySync';
import {useEffect} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {useAuth} from '../context/AuthContext';
import {useCommittee} from '../context/CommitteeContext';
import api from './api';
import {createContext,useContext,createElement} from 'react';
import {useFinancialQueue} from './financialQueue';
const Payments=createContext(null);
export const usePayments=()=>useContext(Payments);

export function useScope() {
    const {user,sessionId}=useAuth();
    const selection=useCommittee();
    return ['page',user?.id,user?.role,sessionId,selection?.confirmed?selection.id:undefined,selection?.ticket];
}

export function pageOptions(scope,path,params={}) {
    const filters=Object.fromEntries(Object.entries(params).sort(([a],[b])=>a.localeCompare(b)));
    return {
        queryKey:[...scope,path,filters],
        staleTime:30000,gcTime:300000,retry:false,refetchOnReconnect:false,
        queryFn:async ({signal})=>{
            const current=()=>!signal.aborted && localStorage.getItem('committee_session_id')===scope[3] &&
                api.defaults.headers.common['X-Committee-Id']===scope[4];
            if (!current()) throw Error('Session changed');
            const {data}=await api.get(path,{params:filters,signal,headers:{'X-Committee-Id':scope[4]},
                financialSession:scope[3],financialGuard:current});
            if (!current()) throw Error('Obsolete response');
            return data;
        }
    };
}

export function usePage(path,params,enabled=true) {
    const scope=useScope();
    return useQuery({...pageOptions(scope,path,params),enabled:enabled && Boolean(scope[4])});
}

export function PageCache({children}) {
    const client=useQueryClient();
    const scope=useScope();
    const confirmed=useSynchronization(client,scope);
    const queue=useFinancialQueue(scope,confirmed);
    const selection=useCommittee();
    const identity=JSON.stringify(scope);
    useEffect(()=>{
        if(!scope[4])return;
        let timer,live=true;
        function rollover(){
            const local=new Date(Date.now()+19800000);
            const delay=Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate()+1)-local.getTime();
            timer=setTimeout(()=>{
                if(!live)return;
                for(const path of ['/summary','/loans/overview','/corrections','/bulletins'])void client.invalidateQueries({queryKey:[...scope,path]});
                rollover();
            },delay+100);
        }
        rollover();
        return ()=>{live=false;clearTimeout(timer)};
    },[client,identity]);
    useEffect(()=>{
        if (!scope[4]) return;
        if (!['Admin','Member'].includes(scope[2])) return;

        const now=new Date(Date.now()+19800000);
        const period={
            year:now.getUTCFullYear(),
            month:now.getUTCMonth()+1
        };

        if(selection?.confirmed &&
            selection.verifiedCommittee?.committee?._id===scope[4]){
            const key=pageOptions(scope,'/committee').queryKey;
            if(client.getQueryData(key)===undefined){
                client.setQueryData(key,selection.verifiedCommittee);
            }
        }

        const pages=[
            ['/summary',{}],
            ['/committee',{}],
            ['/bulletins',{}],
            ['/deposits',period],
            ['/summary',period]
        ];

        if(scope[2]==='Admin'){
            pages.push(['/members',{}],['/history',{}]);
        } else {
            pages.push(['/loans/overview',{}]);
        }

        let stopped=false;
        async function preload(){
            for(const [path,params] of pages){
                if(stopped)break;
                await client.prefetchQuery(pageOptions(scope,path,params));
            }
        }

        void preload();
        return ()=>{
            stopped=true;
            void client.cancelQueries({queryKey:scope});
            client.removeQueries({queryKey:scope});
        };
    },[identity,client]);
    return createElement(Payments.Provider,{value:queue},children);
}
