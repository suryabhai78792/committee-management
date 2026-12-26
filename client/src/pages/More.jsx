import {Expandable} from '../components/Language';
import {Label} from '../components/Language';
import {usePage,usePayments} from '../services/queryKeys';
import {LanguageSetting} from '../components/Language';
import ResourceCapacity from '../components/ResourceCapacity';
import MembershipRequests from '../components/MembershipRequests';
import {AccountSecurity} from '../universal-auth/Security';
import {IdentityRequests} from '../components/IdentityRequests';
import {useCommittee} from '../context/CommitteeContext';
import NameRequest from '../components/NameRequest';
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

export function SettingsPage(){
    const auth=useAuth();
    const selection=useCommittee();
    if(!['Admin','Member'].includes(auth.user?.role))return null;
    return <div className="stack">
        <h2>Settings</h2>
        <details className="card"><summary>Switch Committee</summary>{selection.picker}</details>
        <div className="card"><NameRequest admin={auth.user.role==='Admin'}/></div>
        <AccountSecurity auth={auth} api={api}/>
        <IdentityRequests/>
        {auth.user.role==='Admin'?<AdminSettings/>:<>
        <MembershipRequests/>
        <div className="card"><LanguageSetting/></div>
        </>}
    </div>;
}

function AdminSettings(){
  const {quota,refresh,list}=useCommittee();
  useEffect(()=>{void refresh()},[]);
  const query=usePage('/committee');
  const summary=usePage('/summary');
  const {submit}=usePayments();
  const [msg,set]=useState('');
  const [rows,record]=useState([]);
  const c=query.data?.committee;
  const last=c?.policies?.at(-1);
  async function save(e){
    e.preventDefault();
    try{
      await api.put('/committee',Object.fromEntries(new FormData(e.currentTarget)));
      set('Saved. New rates apply next accounting month.');
      void query.refetch();
    }catch(err){set(err.response?.data?.message||'Could not save')}
  }
  return <div className="stack">
    <CreateCommittee list={list} quota={quota} refresh={refresh}/>
    <div className="card"><LanguageSetting/></div>
    {c && <form key={c.updatedAt} className="card stack" onSubmit={save}>
      <b>{c.name}</b>
      {last && <>
        <p>{c.duration} years · Due day {c.dueDay} · Asia/Kolkata</p>
        <label className="field"><Label en="Next month interest (%)"/><input name="rate" type="number" step="0.01" min="0" required defaultValue={last.rate}/></label>
        <label className="field"><Label en="Next month daily fine (₹)"/><input name="daily" type="number" step="0.01" min="0" required defaultValue={last.daily}/></label>
        {c.policies.map((v,i)=><small key={i}><Label en="From"/> {Math.floor(v.from/12)}-{v.from%12+1} · {v.rate}% · ₹{v.daily}/day</small>)}
      </>}
      {last && <button className="primary"><Label en="Save settings"/></button>}
    </form>}
    {c && <CommitteeNotice/>}
    {summary.data?.dashboard.mature && <button className="primary" onClick={async()=>{
      try{record((await submit('/committee/settle',{})).rows)}catch{set('Settlement pending review')}
    }}><Label en="Calculate settlement"/></button>}
    {rows.map(r=><div className="card" key={r._id}>{r.name} · {r.status} · Offset ₹{r.offset} · Shortfall ₹{r.shortfall} · Payout ₹{r.payout}</div>)}
    <p role="status"><Label en={msg}/></p>
  </div>;
}

export function ActivityPage(){const history=usePage('/history').data;const data=history?.activity||history?.transactions||[];return <div className="stack"><h2><Label en="Activity history"/></h2>{data.map(x=><div className="card" key={x._id}><b>{x.action||x.type}</b><p>{x.description||JSON.stringify(x.details||{})}</p><small>{new Date(x.createdAt||x.effectiveAt).toLocaleString()}</small></div>)}{!data.length&&<div className="card"><Label en="No history available yet."/></div>}</div>}
