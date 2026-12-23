import {Expandable} from '../components/Language';
import {Label} from '../components/Language';
import {usePage,usePayments} from '../services/queryKeys';
import {LanguageSetting} from '../components/Language';
import ResourceCapacity from '../components/ResourceCapacity';
import {useCommittee} from '../context/CommitteeContext';
import{useEffect,useState}from'react';import api from'../services/api';import{Download,Settings,History}from'lucide-react';
export function DownloadPage(){return <div className="card stack"><h2><Label en="Download records"/></h2><p><Label en="Export the financial records available to your account as a CSV file."/></p><a className="primary link-button" href={`${import.meta.env.VITE_API_URL||'http://localhost:5000/api'}/downloads/records`} onClick={e=>{e.preventDefault();api.get('/downloads/records',{responseType:'blob'}).then(r=>{const u=URL.createObjectURL(r.data),a=document.createElement('a');a.href=u;a.download='committee-records.csv';a.click();URL.revokeObjectURL(u)})}}> <Download size={18}/> <Label en="Download CSV"/></a></div>}

export function CreateCommittee({refresh,quota}) {
  const [value,setValue] = useState('');
  const [duration,years]=useState(1);
  const [dueDay,day]=useState(5);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  async function create() {
    if (busy || !value.trim() || !quota?.remaining) return;
    setBusy(true);
    try {
      await api.post('/committees',{name:value.trim(),duration,dueDay});
      setValue('');
      setError('');
    } catch (err) {
      setError(err.response?.data?.code==='COMMITTEE_LIMIT'?'':'Check the committee list before trying again.');
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  return <div className="card stack">
    <ResourceCapacity quota={quota} refresh={refresh}/>
    <label className="field"><Label en="New committee"/><input value={value} onChange={e=>setValue(e.target.value)} /></label>
    <label className="field"><Label en="Duration (years)"/><select value={duration} onChange={e=>years(Number(e.target.value))}>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label>
    <label className="field"><Label en="Due day (5–28)"/><input type="number" min="5" max="28" value={dueDay} onChange={e=>day(Number(e.target.value))}/></label>
    <button className="primary" type="button" disabled={busy || !value.trim() || !quota?.remaining} onClick={create}><Label en="Create committee"/></button>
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
  const {quota,refresh}=useCommittee();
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
    <CreateCommittee quota={quota} refresh={refresh}/>
    <div className="card"><LanguageSetting/></div>
    {c && <form key={c.updatedAt} className="card stack" onSubmit={save}>
      <label className="field"><Label en="Committee name"/><input required name="name" defaultValue={c.name}/></label>
      {last && <>
        <p>{c.duration} years · Due day {c.dueDay} · Asia/Kolkata</p>
        <label className="field"><Label en="Next month interest (%)"/><input name="rate" type="number" step="0.01" min="0" required defaultValue={last.rate}/></label>
        <label className="field"><Label en="Next month daily fine (₹)"/><input name="daily" type="number" step="0.01" min="0" required defaultValue={last.daily}/></label>
        {c.policies.map((v,i)=><small key={i}><Label en="From"/> {Math.floor(v.from/12)}-{v.from%12+1} · {v.rate}% · ₹{v.daily}/day</small>)}
      </>}
      <button className="primary"><Label en="Save settings"/></button>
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
