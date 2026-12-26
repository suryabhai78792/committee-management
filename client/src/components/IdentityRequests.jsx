import {useState} from 'react';
import api from '../services/api';
import {usePage} from '../services/queryKeys';
import {useAuth} from '../context/AuthContext';

export function IdentityRequests(){
    const {user}=useAuth(),admin=user.role==='Admin';
    const query=usePage('/identity');
    const members=usePage('/members',{},admin);
    const [message,set]=useState('');
    async function submit(action,id,extra){
        try{
            await api.post('/identity',{action,id,...extra});
            set('Request updated.');
            await query.refetch();
        }catch{set('Request unavailable. Check eligibility or cancel and resubmit.')}
    }
    return <details className="card"><summary>Member identity approvals</summary>
        {admin&&<form className="stack" onSubmit={async e=>{
            e.preventDefault();
            const {member,photo,...values}=Object.fromEntries(new FormData(e.currentTarget));
            const changes=Object.fromEntries(Object.entries(values).filter(([,v])=>v.trim()));
            if(photo?.size){
                if(photo.size>65000)return set('Use a JPEG or PNG up to 65 KB.');
                const reader=new FileReader();
                reader.onload=()=>submit('create',null,{member,changes:{...changes,photo:reader.result}});
                reader.readAsDataURL(photo);
            }else void submit('create',null,{member,changes});
        }}>
            <label className="field">Member<select required name="member">{members.data?.members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
            <label className="field">Proposed full name<input name="name"/></label>
            <label className="field">Proposed address<input name="address"/></label>
            <label className="field">Proposed photo<input type="file" name="photo" accept="image/jpeg,image/png"/></label>
            <button className="primary">Request change</button>
        </form>}
        <button onClick={()=>query.refetch()}>Refresh approvals</button>
        {query.data?.requests.map(r=><article key={r.id} className="stack" style={{overflowWrap:'anywhere'}}>
            <b>{r.member}</b>
            {r.proposal.name&&<span>Name · {r.proposal.name}</span>}
            {r.proposal.address&&<span>Address · {r.proposal.address}</span>}
            {r.proposal.photo&&<img alt="Proposed profile" width="100" src={r.proposal.photo}/>}
            <span>Local approvals {r.count} / {r.required} · {r.consent?'Consent received':'Consent pending'}</span>
            {r.mine&&!r.consent&&<button onClick={()=>submit('consent',r.id)}>I consent to this change</button>}
            {!admin&&!r.voted&&<button onClick={()=>submit('vote',r.id)}>Approve for this committee</button>}
            {r.owner&&<><button disabled={!r.ready} onClick={()=>submit('apply',r.id)}>Apply approved change</button>
                <button onClick={()=>submit('cancel',r.id)}>Cancel request</button></>}
        </article>)}
        {message&&<p role="status">{message}</p>}
    </details>;
}
