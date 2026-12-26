import {useEffect,useState} from 'react';
import api from '../services/api';
import {useAuth} from '../context/AuthContext';
import {useCommittee} from '../context/CommitteeContext';

export default function MembershipRequests({admin=false,capacity}){
    const {logout}=useAuth();
    const {refresh}=useCommittee();
    const [data,set]=useState({});
    const [message,notice]=useState('');
    const [busy,wait]=useState(false);
    const [code,show]=useState('');
    const path=admin?'/membership/sent':'/membership';
    async function load(){
        try{set((await api.get(path)).data)}
        catch{notice('Cannot load requests.')}
    }
    useEffect(()=>{void load()},[]);
    async function send(action,body={},form){
        if(busy)return;
        wait(true);
        notice('');
        try{
            const {data}=await api.post('/membership/'+action,body);
            if(data.signIn){await logout();return}
            show(data.code||'');
            form?.reset();
            notice(action==='accept'?'Membership added. Switch in Profile.':'Request updated.');
            await load();
            if(action==='accept')await refresh();
        }catch(e){notice(e.response?.data?.message||'Could not verify request. Refresh before retrying.')}
        finally{wait(false)}
    }
    const p=data.pending;
    return <section className="card stack membership-requests">
        <b>{admin?'Invite existing Member':'Committee invitations'}</b>
        {admin && <p role="status">{capacity?'Members · '+capacity.used+' of '+capacity.maximum+' · '+capacity.remaining+' available':'Member capacity unavailable'}</p>}
        <details><summary>Manage invitations</summary>
            <button disabled={busy} onClick={load}>Refresh</button>
            {admin?<><form className="stack" onSubmit={e=>{
                e.preventDefault();
                const form=e.currentTarget,values=Object.fromEntries(new FormData(form));
                void send('invite',{...values,installment:Number(values.installment)},form);
            }}>
                <label className="field">Permanent User ID<input name="userId" required pattern="[a-f0-9]{24}" autoComplete="off"/></label>
                <label className="field">Member invitation code<input name="code" required autoComplete="off"/></label>
                <label className="field">Name in this committee<input name="name" required maxLength={100}/></label>
                <label className="field">Monthly installment<input name="installment" type="number" min="0" step="0.01" required/></label>
                <button className="primary" disabled={busy||!capacity?.remaining}>Send invitation</button>
            </form>
            {data.rows?.map(r=><p key={r.request}>{r.name} · Pending <button disabled={busy} onClick={()=>send('cancel',{request:r.request})}>Cancel invitation</button></p>)}</>:
            p?<form className="stack" onSubmit={e=>{
                e.preventDefault();
                void send('accept',{request:p.request,...Object.fromEntries(new FormData(e.currentTarget))});
            }}>
                <p>{p.committee} · {p.name} · ₹{p.installment} monthly · Expires {new Date(p.expires).toLocaleString()}</p>
                {p.first && <><p>Choose a new private password for all committees. Acceptance signs out every device. Admins cannot reset a shared password.</p>
                    <label className="field">New password<input name="password" type="password" autoComplete="new-password" required minLength={8}/></label>
                    <label className="field">Confirm password<input name="confirmPassword" type="password" autoComplete="new-password" required/></label></>}
                <button className="primary" disabled={busy}>Accept invitation</button>
                <button type="button" disabled={busy} onClick={()=>send('reject',{request:p.request})}>Reject invitation</button>
            </form>:<>
                <p>Share only with your chosen Admin. Generating a new code replaces the old one. Valid for 24 hours.</p>
                <button disabled={busy} onClick={()=>send('code')}>Generate invitation code</button>
                {code && <p style={{overflowWrap:'anywhere'}}>{code}</p>}
            </>}
        </details>
        {message && <p role="status">{message}</p>}
    </section>;
}
