import {useState} from 'react';
import {usePage} from '../services/queryKeys';
import {useCommittee} from '../context/CommitteeContext';
import api from '../services/api';

export function Support(){
    const {id}=useCommittee();
    const history=usePage('/support');
    const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
    async function send(event){
        event.preventDefault();
        if(busy)return;
        const form=event.currentTarget;
        setBusy(true);
        try{
            await api.post('/support',Object.fromEntries(new FormData(form)),{headers:{'X-Committee-Id':id}});
            form.reset();
            setMessage('Ticket saved. Support desk connection pending.');
            await history.refetch();
        }catch{setMessage('Check My Support Tickets before retrying.')}
        finally{setBusy(false)}
    }
    return <section className="stack">
        <article className="card"><h3>User Guide</h3>
            Select your role in Account Settings. Choose a committee in Committee Settings.
            Open History to review posted records. Use the bell to read notices and open Messages.
        </article>
        <article className="card"><h3>Frequently Asked Questions</h3>
            <strong>Why is a committee missing?</strong><p>Only committees available to the selected role appear. Check your membership with the committee Admin.</p>
            <strong>How do I recover access?</strong><p>Use Forgot Password or Forgot User ID on the sign-in screen with your verified email.</p>
        </article>
        <form onSubmit={send} className="card stack">
            <label className="field">Request type<select name="category"><option value="problem">Report a Problem</option>
                <option value="contact">Contact Support</option></select></label>
            <label className="field">Message · Never include passwords, PINs or OTPs<textarea name="body" required maxLength={1500}/></label>
            <button disabled={busy} className="primary">Save ticket</button><span role="status">{message}</span>
        </form>
        <h3>My Support Tickets</h3>
        {history.isError&&<span role="alert">Ticket list unavailable</span>}
        {history.data?.rows.map(row=><article key={row._id} className="card" style={{overflowWrap:'anywhere'}}>
            <strong>{row.state} · {new Date(row.createdAt).toLocaleString()}</strong><p>{row.body}</p>{row.reply}
        </article>)}
    </section>;
}
