import {useState} from 'react';
import {usePage} from '../services/queryKeys';
import api from '../services/api';
import {useCommittee} from '../context/CommitteeContext';

const path='/committee/name-requests';
export default function NameRequest({admin}){
    const {refresh,id}=useCommittee();
    const query=usePage(path);
    const request=query.data?.request;
    const [busy,setBusy]=useState(false);
    const [message,setMessage]=useState('');
    async function send(event){
        event.preventDefault();
        if(busy)return;
        setBusy(true);
        try{
            const result=await api.post(admin?path:path+'/'+request.id+'/approve',
                admin?Object.fromEntries(new FormData(event.currentTarget)):{},{headers:{'X-Committee-Id':id}});
            setMessage(result.data.message);
            await refresh();
        }catch(error){setMessage(error.response?.data?.message||'Could not confirm request')}
        finally{setBusy(false);void query.refetch()}
    }
    return <section>
        {query.isError && <p role="alert">Name requests unavailable</p>}
        {query.isSuccess && (request||admin) && <form className="stack" onSubmit={send}>
            <b>Committee Name Change</b>
            {request?<span>{request.name} · {request.count}/{request.required} approvals</span>:
                <input aria-label="New committee name" name="name" required/>}
            {(!request || (!admin && !request.voted)) && <button className="primary" disabled={busy}>
                {admin?'Request change':'Approve name'}</button>}
        </form>}
        <small role="status">{message}</small>
    </section>;
}
