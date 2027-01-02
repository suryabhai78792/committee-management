import {useState} from 'react';

export function SecurityForm({title,fields,submit,done}){
    const [busy,set]=useState(false),[message,notice]=useState('');
    async function send(e){
        e.preventDefault();
        if(busy)return;
        const form=e.currentTarget;
        set(true);notice('');
        try{
            const result=await submit(Object.fromEntries(new FormData(form)));
            form.reset();
            notice(result?.message||done||'Updated.');
        }catch(error){
            const data=error.response?.data;
            notice(data?.remaining?'Incorrect M-PIN. Attempts left: '+data.remaining:
                data?.message||'Could not complete this request. Check your details and connection.');
        }finally{set(false)}
    }
    return <form className="stack" onSubmit={send}>
        {fields.map(([name,label,type='password'])=><label className="field" key={name}>{label}
            <input required name={name} type={type==='pin'?'password':type}
                autoComplete={type==='pin'?'off':name==='currentPassword'?'current-password':type==='email'?'email':'new-password'}
                {...(type==='pin'?{inputMode:'numeric',pattern:'[0-9]{6}',maxLength:6}:{})}/>
        </label>)}
        <button className="primary" disabled={busy}>{busy?'Please wait…':title}</button>
        {message&&<p role="status">{message}</p>}
    </form>;
}
const password=[['password','New password (10+ characters)'],['confirm','Confirm new password']];
const current=['currentPassword','Current password'];
export const PinSetup=({save,exists})=><SecurityForm title={exists?'Change M-PIN':'Create M-PIN'} submit={save}
    fields={[['password','Account password'],['pin','Six-digit M-PIN','pin'],['confirm','Confirm M-PIN','pin']]}/>;
export const Forgot=({post})=><SecurityForm title="Send recovery link" fields={[[ 'email','Registered email','email']]} submit={v=>post('/auth/forgot',v)}/>;
export function LinkAction({link,post,leave}){
    const [purpose,token]=link.split('.');
    const titles={signup:'Verify account',onboard:'Verify email and activate Global User ID',identify:'Email my User ID',reset:'Reset password',verify:'Verify email',old:'Approve email change',next:'Verify new email'};
    return <main className="login-wrap"><section className="login-card stack">
        <h2>{titles[purpose]||'Invalid link'}</h2>
        {titles[purpose]&&<SecurityForm title={titles[purpose]} fields={purpose==='signup'?[['password','Re-enter signup password']]:purpose==='reset'?password:[]}
            submit={async values=>{
                const result=await post('/auth/complete',{purpose,token,...values});
                return {message:result.message||(result.id?'Activated. User ID: '+(result.globalId||result.id):'Confirmed. Sign in again.')};
            }}/>}
        <button onClick={leave}>Return to sign in</button>
    </section></main>;
}
export function ProfileSecurity({auth,api}){
    const u=auth.user;
    return <section className="card stack" style={{overflowWrap:'anywhere'}}>
        <strong>{u.name} · {u.role}</strong>
        <span>{u.globalId||u.username}</span>
        <span>{u.email} · {u.verified?'Email verified':'Email unverified'}</span>
        <span>{u.mobile} · Registered contact</span>
        <span>{u.address}</span>
        {!u.globalId&&<details><summary>Claim Global User ID</summary>
            <SecurityForm title="Claim ID" fields={[[ 'globalId','Choose a username · @spriti.com','text'],current]}
                submit={async values=>{await api.post('/auth/claim',values);auth.clearAuth()}}/>
        </details>}
        <details><summary>Change password</summary>
            <SecurityForm title="Change password" fields={[current,...password]}
                submit={async values=>{await api.post('/auth/change-password',values);auth.clearAuth()}}/>
        </details>
    </section>
}
export function AccountSecurity({auth,api}){
    const [sessions,list]=useState([]),[error,set]=useState('');
    const load=()=>api.get('/auth/sessions').then(r=>list(r.data.sessions)).catch(()=>set('Sessions unavailable.'));
    return <section className="card stack" style={{overflowWrap:'anywhere'}}>
        <h3>Account security</h3>
        <span>Permanent User ID · {auth.accountId}</span>
        <details><summary>{auth.user.verified?'Change email':'Verify email or resend'}</summary>
            <SecurityForm title="Send verification link" fields={[current,['email','Email address','email']]}
                submit={v=>api.post('/auth/verify-email',v).then(r=>r.data)}/>
        </details>
        <details><summary>Change password</summary><SecurityForm title="Change password" fields={[current,...password]}
            submit={async v=>{await api.post('/auth/change-password',v);auth.clearAuth()}}/></details>
        <details><summary>{auth.pinSet?'Change M-PIN':'Create M-PIN'}</summary><PinSetup save={auth.savePin} exists={auth.pinSet}/></details>
        {auth.pinSet&&<button onClick={auth.lock}>Lock now</button>}
        <details onToggle={e=>{if(e.currentTarget.open)void load()}}><summary>Active sessions</summary>
            {sessions.map(s=><p key={s.sessionId}>{s.deviceName||'Browser'} · {new Date(s.loginAt).toLocaleString()}
                {s.current?' · This device':<button onClick={()=>api.delete('/auth/sessions/'+s.sessionId).then(load).catch(()=>set('Unable to revoke session.'))}>Sign out device</button>}</p>)}
            {error}
        </details>
    </section>;
}
