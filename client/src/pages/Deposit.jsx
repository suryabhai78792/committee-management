import {collectionStart} from '../utils/paymentWindow';
import {useAuth} from '../context/AuthContext';
import {useCommittee} from '../context/CommitteeContext';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {usePage,usePayments} from '../services/queryKeys';
import {PaymentDetails} from '../components/FinancialCalculation';
import {Label} from '../components/Language';
import {amount} from './FinancialReport';
import {ChevronLeft,ChevronRight,Plus,ReceiptText} from 'lucide-react';

import {registerName} from '../utils/registerName';
const columns=[['monthly','Monthly','किस्त'],['loan','Loan','ऋण वापसी'],['interest','Interest','ब्याज'],['fine','Fine','जुर्माना'],['total','Total','कुल']];
function Register({period,change}){
    const [year,month]=period.split('-').map(Number);
    const query=usePage('/deposits',{year,month});
    const {register,deposits}=query.data||{};
    const date=offset=>new Date(Date.UTC(year,month-1+offset,1));
    const move=offset=>change(date(offset).toISOString().slice(0,7));
    return <>
        <div className="month-bar">
            <button aria-label="Previous month" onClick={()=>move(-1)}><ChevronLeft/></button>
            <b>{date(0).toLocaleDateString('en-IN',{month:'long',year:'numeric',timeZone:'UTC'})}</b>
            <button aria-label="Next month" onClick={()=>move(1)}><ChevronRight/></button>
        </div>
        {register&&query.readOnly&&<small><Label hi="पिछला रजिस्टर" en="Last saved register"/></small>}
        {!register&&(query.isError||query.isPaused)?<button onClick={()=>query.refetch()}><Label en="Retry"/></button>:!register?<p>Loading…</p>:<>
            <div className="table-wrap" role="region" tabIndex={0} aria-label="Monthly register"><table><thead><tr><th>SN</th><th><Label en="Name" hi="नाम"/></th>
                {columns.map(([key,en,hi])=><th key={key}><Label en={en} hi={hi}/></th>)}</tr></thead>
                <tbody>{deposits.map((d,i)=><tr key={d._id}><td>{i+1}</td><td>{registerName(d.member?.name??d.receipt?.name??'—')}</td>
                    {columns.map(([key])=><td key={key}>{amount(register.entries[i][key])}</td>)}</tr>)}
                {!deposits.length&&<tr><td colSpan={7} className="empty"><Label en="No records for this month" hi="इस महीने कोई रिकॉर्ड नहीं"/></td></tr>}</tbody>
                <tfoot><tr><th colSpan={2}><Label en="Total" hi="कुल"/></th>{columns.map(([key])=><th key={key}>{amount(register.totals[key])}</th>)}</tr></tfoot>
            </table></div>
            <div className="summary-strip">{[['back','Back','वापस'],['received','Received','प्राप्त'],['total','Total','कुल']].map(([key,en,hi])=>
                <span key={key}><Label en={en} hi={hi}/> <b>{amount(register.totals[key])}</b></span>)}</div>
        </>}
    </>;
}

function paise(value){
    if(!/^\d{1,12}(\.\d{1,2})?$/.test(value))return null;
    const [whole,part='']=value.split('.');
    return BigInt(whole)*100n+BigInt(part.padEnd(2,'0'));
}
const asMoney=n=>amount(String(n/100n)+'.'+String(n%100n).padStart(2,'0'));

function AddRecord({member,done}){
    const query=usePage('/loans/overview',{member});
    const {message,submit}=usePayments();
    const [value,set]=useState('');
    const [busy,working]=useState(false);
    const [error,fail]=useState('');
    if(query.readOnly)return <p role="alert"><Label en={query.error?.response?.data?.message||'Could not verify bill'}/></p>;
    if(!query.data)return <p><Label en="Loading…"/></p>;
    const {bill,info}=query.data;
    if(query.data.upcoming)return <p>Collection starts in {query.data.personal.nextMonth}.</p>;
    if(!bill || info.paid)return <p><Label en={info.paid?'Already collected for this month':'Committee matured'}/></p>;
    const actual=paise(value),minimum=paise(bill.minimum),principal=paise(bill.principal);
    const valid=actual!=null && actual>=minimum && actual<=minimum+principal;
    const extra=valid?actual-minimum:0n;
    async function save(event){
        event.preventDefault();
        if(!valid || busy)return;
        working(true);
        try{
            const {period,day,minimum,principal}=bill;
            const data=await submit('/deposits',{member,period,day,minimum,principal,actual:value});
            done(data.receipt);
        }catch(e){
            fail(e.response?.data?.message||'Check confirmation before retrying.');
            void query.refetch();
        }finally{working(false)}
    }
    return <PaymentDetails bill={bill}>
        <form onSubmit={save} className="card stack">
            <label className="field"><Label hi="जमा राशि" en="Actual deposit"/>
                <input aria-label="Actual deposit" inputMode="decimal" required value={value} onChange={e=>set(e.target.value)}/>
            </label>
            {value && !valid && <p role="alert"><Label hi="इस सीमा में राशि भरें" en="Enter"/> {amount(bill.minimum)} – {asMoney(minimum+principal)}</p>}
            <div className="metric"><Label hi="मूलधन वापसी" en="Principal repayment"/><b>{asMoney(extra)}</b></div>
            <div className="metric"><Label hi="शेष ऋण" en="Remaining loan"/><b>{asMoney(principal-extra)}</b></div>
            {bill.day<collectionStart(bill.dueDay) && <p><Label en="Collection starts on day"/> {collectionStart(bill.dueDay)}.</p>}
            <button className="primary" disabled={!valid || busy || bill.day<collectionStart(bill.dueDay) || query.isFetching}><Label en="Save record"/></button>
            {message && <p role="status"><Label en={message}/></p>}{error && <p role="alert"><Label en={error}/></p>}
        </form>
    </PaymentDetails>;
}

export default function Deposit(){
    const {submit,message}=usePayments();
    const [posting,setPosting]=useState(false);
    const [notice,setNotice]=useState('');
    const today=new Date(Date.now()+19800000).toISOString().slice(0,10);
    const [period,change]=useState(today.slice(0,7));
    const [expense,toggle]=useState(false);
    async function post(event){
        event.preventDefault();
        if(posting)return;
        const form=event.currentTarget;
        setPosting(true);
        setNotice('');
        try{
            await submit('/committee/expenses',Object.fromEntries(new FormData(form)));
            form.reset();
            toggle(false);
            setNotice('Expense posted');
        }catch(error){
            setNotice(error.response?.data?.message||'Check Expense History before retrying');
        }finally{setPosting(false)}
    }
    const {user}=useAuth();
    const {id:committee}=useCommittee();
    const people=usePage('/members');
    const [member,select]=useState('');
    const [receipt,setReceipt]=useState(null);
    const [show,open]=useState(false);
    const members=people.data?.members.filter(m=>m.active)||[];
    const id=member||members[0]?.id;
    return <div className="stack">
        <div className="page-title flex flex-col items-start gap-3">
            <div className="relative flex w-full items-center justify-between">
                <small><Label hi="मासिक रजिस्टर" en="Monthly register"/></small>
            </div>
            {!show&&<div className="flex w-full items-center justify-between">
                {user.role==='Admin'&&<button className="inline-flex items-center gap-1.5 rounded-md w-32 justify-center bg-gray-200 px-3 py-1.5 text-xs font-medium text-violet-700 transition hover:bg-gray-300" data-action="expense" aria-expanded={expense} onClick={()=>toggle(!expense)}><ReceiptText size={15}/>Expense</button>}
                <button className="inline-flex items-center gap-1.5 rounded-md bg-green-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-green-800" data-action="add" disabled={!id||people.readOnly} onClick={()=>{open(true);setReceipt(null);toggle(false)}}><Plus size={15}/>Add record</button>
            </div>}
        </div>
        {receipt && <><PaymentDetails bill={receipt}/><button className="primary" onClick={()=>setReceipt(null)}>Dismiss receipt</button></>}
        {show&&<>
            <label className="field"><Label en="Member"/><select value={id} onChange={e=>select(e.target.value)}>
                {members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
            </select></label>
            {id && <AddRecord key={id} member={id} done={r=>{change(today.slice(0,7));open(false);setReceipt(r)}}/>}
            <button onClick={()=>open(false)}><Label en="Cancel"/></button>
        </>}
        {people.isError && <p><Label en="Members unavailable"/></p>}
        {!show && expense && user?.role==='Admin' && <section className="card expense" key={committee}>
            <form className="stack" onSubmit={post}>
                <Label hi="खर्च दर्ज करते समय समिति के सभी सक्रिय और निष्क्रिय सदस्यों में बराबर बँटेगा।" en="All members at posting, including inactive members, share this expense equally. Members can see the category and purpose."/>
                <label className="field"><Label hi="राशि" en="Amount (₹)"/><input required name="amount" type="number" min="0.01" step="0.01"/></label>
                <label className="field"><Label hi="तारीख" en="Date"/><input required name="date" type="date" min={today.slice(0,8)+'01'} max={today} defaultValue={today}/></label>
                <label className="field"><Label hi="श्रेणी" en="Category"/><input required name="category" maxLength={160}/></label>
                <label className="field"><Label hi="उद्देश्य" en="Purpose"/><input required name="purpose" maxLength={160}/></label>
                <label className="field"><Label hi="रसीद अपलोड उपलब्ध नहीं है" en="Receipt upload unavailable"/><input type="file" disabled/></label>
                <button className="primary" disabled={posting||people.readOnly}><Label en="Post expense"/></button>
                <div role="status"><Label en={notice||message}/></div>
                <Link to="/history?expenses=1"><Label en="Expense History"/></Link>
            </form>
        </section>}
        {!expense && notice && <p role="status" data-expense-result="">
            {notice==='Expense posted'?<Label hi="खर्च दर्ज हो गया" en="Expense posted"/>:notice}
        </p>}
        {!show&&<Register period={period} change={change}/>}
        <Link to="/history"><Label en="Receipt history"/></Link>
    </div>;
}
