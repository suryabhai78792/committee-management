import {Expandable} from '../components/Language';
import {Label} from '../components/Language';
import {usePage,usePayments} from '../services/queryKeys';
import {LanguageSetting} from '../components/Language';
import ResourceCapacity from '../components/ResourceCapacity';
import MembershipRequests from '../components/MembershipRequests';
import {PinSetup} from '../universal-auth/Security';
import {Link,Navigate,useParams} from 'react-router-dom';
import {ChevronRight,UserRound,Users,Smartphone,KeyRound,Monitor,Wallet,
  Repeat,PenLine,Calendar,Percent,Info,Languages,LifeBuoy,Shield} from 'lucide-react';
import {Support} from './Support';
import {version} from '../../package.json';
import {capabilities} from '../universal-ui/nativeBridge';
import {IdentityRequests} from '../components/IdentityRequests';
import {useCommittee} from '../context/CommitteeContext';
import NameRequest from '../components/NameRequest';
import {SecurityForm} from '../universal-auth/Security';
import {useAuth} from '../context/AuthContext';
import{useEffect,useState}from'react';import api from'../services/api';import{Download,Settings,History}from'lucide-react';
import {useLanguage} from '../components/Language';
import {workbook,pdfReport} from '../services/reportFiles';
import {useRef} from 'react';
export function DownloadPage(){
  const {mode}=useLanguage(),{id}=useCommittee();
  const [busy,setBusy]=useState(false),[failed,setFailed]=useState(false);
  const root=useRef(null);
  async function save(ext){
    setBusy(true);setFailed(false);
    try{
      const {data}=await api.get('/downloads/records',{headers:{'X-Committee-Id':id}});
      const file=ext==='xlsx'?workbook(data.records,mode):await pdfReport(data.records,mode);
      if(!root.current||api.defaults.headers.common['X-Committee-Id']!==id)return;
      const url=URL.createObjectURL(file),link=document.createElement('a');
      link.href=url;link.download='committee-records.'+ext;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch{setFailed(true)}finally{setBusy(false)}
  }
  return <div ref={root} className="card stack"><h2>Download records</h2>
    {['xlsx','pdf'].map(ext=><button className="primary" key={ext} disabled={busy} onClick={()=>save(ext)}>
      <Download size={18}/>{ext==='xlsx'?'Excel Report (.xlsx)':'PDF Report (.pdf)'}</button>)}
    {failed&&<p role="alert">Download failed. Check access and try again.</p>}
  </div>
}


export function CreateCommittee({refresh,quota,list=[]}) {
  const [value,setValue] = useState('');
  const [duration,years]=useState(1);
  const today=new Date(Date.now()+19800000).toISOString().slice(0,10);
  const [month,setMonth]=useState(today.slice(0,7));
  const [slot,setSlot]=useState('');
  const occupied=new Set(list.map(c=>c.dueDay));
  const startDate=month+'-'+slot;
  const invalid=!slot || !month || startDate<today || occupied.has(Number(slot));
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  async function create() {
    if (busy || invalid || !value.trim() || !quota?.remaining) return;
    setBusy(true);
    try {
      await api.post('/committees',{name:value.trim(),duration,startDate});
      setValue('');
      setError('');
    } catch (err) {
      setError(err.response?.data?.message||'Check the committee list before trying again.');
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  return <div className="card stack">
    <ResourceCapacity quota={quota} refresh={refresh}/>
    <label className="field"><Label en="Committee Name"/><input value={value} onChange={e=>setValue(e.target.value)} /></label>
    <label className="field"><Label en="Duration (years)"/><select value={duration} onChange={e=>years(Number(e.target.value))}>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label>
    <label className="field">Committee Start Date
      <input type="month" min={today.slice(0,7)} value={month} onChange={e=>setMonth(e.target.value)}/>
    </label>
    <label className="field">Recurring day
      <select value={slot} onChange={e=>setSlot(e.target.value)}>
        <option value="">Select day</option>
        {[5,10,15,20,25].map(n=>{
          const day=String(n).padStart(2,'0');
          const status=occupied.has(n)?'Occupied':month+'-'+day<today?'Past':'Available';
          return <option key={n} value={day} disabled={status!=='Available'}>{n} · {status}</option>;
        })}
      </select>
    </label>
    {slot && invalid && <p role="alert">Choose an available date today or later.</p>}
    <button className="primary" type="button" disabled={busy || invalid || !value.trim() || !quota?.remaining} onClick={create}><Label en="Create committee"/></button>
    {error && <p role="alert"><Label en={error}/></p>}
  </div>;
}

function CommitteeNotice(){
  const {id}=useCommittee();
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const [operation,reset]=useState(()=>crypto.randomUUID());
  async function send(e){
    e.preventDefault();
    if(busy)return;
    const form=e.currentTarget;
    setBusy(true);
    try{
      await api.post('/bulletins/committee',{...Object.fromEntries(new FormData(form)),operation},
        {headers:{'X-Committee-Id':id}});
      form.reset();
      reset(crypto.randomUUID());
      setMessage('Committee notice sent');
    }catch(err){setMessage(err.response?.data?.message||'Check delivery before retrying')}
    finally{setBusy(false)}
  }
  return <Expandable className="card"><summary><Label en="Committee notice"/></summary>
    <form className="stack" onSubmit={send}>
      <label className="field"><Label en="Title"/><input required name="title" maxLength={90}/></label>
      <label className="field"><Label en="Message"/><textarea required name="body" maxLength={600}/></label>
      <button disabled={busy} className="primary"><Label en="Send to this committee"/></button>
      <span role="status"><Label en={message}/></span>
    </form>
  </Expandable>;
}

export function settings(admin){
    return [
        ['account','Account Settings',UserRound,'Role, MPIN and devices',[
            ['switch','Switch Account',Repeat],['pin','Set / Change MPIN',KeyRound],
            ['devices','Active Devices',Monitor],...(admin?[['quota','Subscription & Member Quota',Wallet]]:[])
        ]],
        ['committee','Committee Settings',Users,'Committee selection and rules',[
            ['switch','Switch Committee',Repeat],
            ...(admin?[['name','Change Committee Name',PenLine],['fine','Set Daily Fine',Calendar],
                ['interest','Set Loan Interest Rate',Percent]]:[]),
            ['info','Committee Information',Info],...(admin?[]:[['rules','Interest & Fine Rules',Percent]])
        ]],
        ['application','Application Settings',Smartphone,'Language, support and privacy',[
            ['language','Language',Languages],['help','Help & Support',LifeBuoy],
            ['privacy','Privacy Policy',Shield],['about','About Application',Info]
        ]]
    ];
}
function Devices(){
    const [error,setError]=useState(false);
    const query=usePage('/auth/sessions');
    async function revoke(id){
        try{await api.delete('/auth/sessions/'+encodeURIComponent(id));await query.refetch()}
        catch{setError(true)}
    }
    return <div className="stack">{(query.isError||error)&&<p role="alert">Session update unavailable</p>}
        {query.data?.sessions.map(s=><div key={s.sessionId} className="card">
            {s.deviceName||'Browser'} · {new Date(s.loginAt).toLocaleString()}
            {s.current?' · This device':<button onClick={()=>revoke(s.sessionId)}>Sign out device</button>}
        </div>)}</div>;
}
function Subscription({selection}){
    const members=usePage('/members');
    const capacity=members.data?.capacity;
    return <div className="stack">
        <div className="card">{capacity?'Member quota · '+capacity.used+' of '+capacity.maximum:'Member quota unavailable'}</div>
        <CreateCommittee {...selection}/>
    </div>;
}
function Accounts(){
    const auth=useAuth(),query=usePage('/auth/roles');
    const [error,setError]=useState(false);
    return <div className="stack">
        {(error||query.isError)&&<p role="alert">Account switch unavailable</p>}
        {query.data?.roles.map(role=>role===auth.user.role?<strong key={role}>{role} · Current</strong>:
            <button className="primary" key={role} onClick={()=>auth.switchRole(role).catch(()=>setError(true))}>{role}</button>)}
    </div>;
}
export function SettingsPage(){
    const auth=useAuth(),selection=useCommittee();
    const admin=auth.user.role==='Admin';
    const root=settings(admin);
    const path=useParams()['*']||'';
    const [name,key,...extra]=path.split('/');
    const group=root.find(row=>row[0]===name);
    const option=group?.[4].find(row=>row[0]===key);
    if(extra.length||(name&&!option))return <Navigate replace to="/settings"/>;
    function destination(){
        switch(path){
            case 'account/switch':return <Accounts/>;
            case 'account/pin':return <PinSetup save={auth.savePin} exists={auth.pinSet}/>;
            case 'account/devices':return <Devices/>;
            case 'account/quota':return <Subscription selection={selection}/>;
            case 'committee/switch':return selection.picker;
            case 'committee/name':return <NameRequest admin/>;
            case 'application/language':return <LanguageSetting/>;
            case 'application/help':return <Support/>;
            case 'application/privacy':return <article className="card">
                <p>Committee Management uses contact details, sign-in and device records, membership, payments, loans, messages and support tickets to manage accounts and committee activity.</p>
                <p>Records are stored in the server database. This device also stores session and offline application data. Committee access depends on role and membership. Account recovery uses the registered email and configured delivery provider.</p>
                <p>Use Help &amp; Support → Contact Support for data access or deletion requests. Retention periods, external recipients, legal review and external contact details are pending confirmation.</p>
            </article>;
            case 'application/about':return <article className="card">Committee Management · {version} · {capabilities().platform}
                <p>Build · {__APP_BUILD__}</p><p>Developer and release details pending confirmation.</p>
                <h3>Direct dependency licenses</h3>
                {__APP_LICENSES__.map(([name,version,license])=><p key={name}>{name} {version} · {license}</p>)}</article>;
            default:return <CommitteeDetails key={key} page={key} admin={admin}/>;
        }
    }
    return <section className="stack settings-page">
        <h2>{option?.[1]||group?.[1]||'Settings'}</h2>
        {option?destination():root.map(([category,,,,items])=>
            <nav className="card" key={category}>{items.map(([id,title,Icon])=>
                <Link key={id} state={{fromSettings:true}} to={'/settings/'+category+'/'+id}>
                    <Icon/><span>{title}</span><ChevronRight/>
                </Link>)}
            </nav>)}
        {!option&&!auth.user.globalId&&<details><summary>Complete account setup</summary>
         <SecurityForm title="Send setup link" fields={[['globalId','User ID ending in @spiriti.com','text'],
            ['email','Recovery email','email'],['currentPassword','Current password']]}
            submit={v=>api.post('/auth/onboard',v).then(r=>r.data)}/>
       </details>}
    </section>;
}

function ShareProfile(){
    const [committee,setCommittee]=useState(''),[name,setName]=useState(''),[message,setMessage]=useState('');
    async function share(event){
        event.preventDefault();
        try{
            const {data}=await api.post('/auth/share',{committee,name,confirm:Boolean(name)});
            if(name){setMessage('Access granted for ten minutes.');setName('');setCommittee('')}
            else setName(data.name);
        }catch{setMessage('Check committee ID and verified account details.')}
    }
    return <form className="card stack" onSubmit={share}>
        <label className="field">Target committee ID<input required value={committee} onChange={e=>{
            setCommittee(e.target.value.trim());setName('');setMessage('');
        }}/></label>
        {name&&<p>Allow the Admin of {name} to see your name, ID, email and address and add you as a member within ten minutes?</p>}
        <button className="primary">{name?'Allow sharing and membership':'Check committee'}</button>
        <span role="status">{message}</span>
    </form>;
}

function CommitteeDetails({page,admin}){
  const query=usePage('/committee');
  const summary=usePage('/summary');
  const {submit}=usePayments();
  const [msg,set]=useState('');
  const [rows,record]=useState([]);
  const c=query.data?.committee;
  const last=c?.policies?.at(-1);
  async function save(e){
    e.preventDefault();
    if(!admin||!['fine','interest'].includes(page))return;
    try{
      await api.put('/committee',Object.fromEntries(new FormData(e.currentTarget)));
      set('Saved. New rates apply next accounting month.');
      void query.refetch();
    }catch(err){set(err.response?.data?.message||'Could not save')}
  }
  return <div className="stack">
    {query.isError&&!c&&<p role="alert">Committee information unavailable</p>}
    {c && <form key={c.updatedAt} className="card stack" onSubmit={save}>
      <b>{c.name}</b>
      {last && <>
        <p>{c.duration} years · Due day {c.dueDay} · Asia/Kolkata</p>
        {admin&&['fine','interest'].includes(page)&&<>
        <label className="field"><Label en="Next month interest (%)"/><input name="rate" readOnly={page!=='interest'} type="number" step="0.01" min="0" required defaultValue={last.rate}/></label>
        <label className="field"><Label en="Next month daily fine (₹)"/><input name="daily" readOnly={page!=='fine'} type="number" step="0.01" min="0" required defaultValue={last.daily}/></label>
        </>}
        {c.policies.map((v,i)=><small key={i}><Label en="From"/> {Math.floor(v.from/12)}-{v.from%12+1} · {v.rate}% · ₹{v.daily}/day</small>)}
      </>}
      {admin&&last&&['fine','interest'].includes(page)&&<button className="primary" disabled={query.readOnly}><Label en="Save settings"/></button>}
    </form>}
    {page==='info'&&<><p>Committee ID · {c?._id}</p><ShareProfile/><IdentityRequests/>{admin?<CommitteeNotice/>:<MembershipRequests/>}</>}
    {admin&&page==='info'&&summary.data?.dashboard.mature && <button className="primary" onClick={async()=>{
      try{record((await submit('/committee/settle',{})).rows)}catch{set('Settlement pending review')}
    }}><Label en="Calculate settlement"/></button>}
    {rows.map(r=><div className="card" key={r._id}>{r.name} · {r.status} · Offset ₹{r.offset} · Shortfall ₹{r.shortfall} · Payout ₹{r.payout}</div>)}
    <p role="status"><Label en={msg}/></p>
  </div>;
}

export function ActivityPage(){const history=usePage('/history').data;const data=history?.activity||history?.transactions||[];return <div className="stack"><h2><Label en="Activity history"/></h2>{data.map(x=><div className="card" key={x._id}><b>{x.action||x.type}</b><p>{x.description||JSON.stringify(x.details||{})}</p><small>{new Date(x.createdAt||x.effectiveAt).toLocaleString()}</small></div>)}{!data.length&&<div className="card"><Label en="No history available yet."/></div>}</div>}
