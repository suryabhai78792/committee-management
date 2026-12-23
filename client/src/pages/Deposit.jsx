import {useAuth} from '../context/AuthContext';
import {useCommittee} from '../context/CommitteeContext';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {usePage,usePayments} from '../services/queryKeys';
import {PaymentDetails} from '../components/FinancialCalculation';
import {Label} from '../components/Language';
import {amount} from './FinancialReport';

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
    if(query.isError)return <p role="alert"><Label en={query.error.response?.data?.message||'Could not verify bill'}/></p>;
    if(!query.data)return <p><Label en="Loading…"/></p>;
    const {bill,info}=query.data;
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
            {bill.day<bill.dueDay-4 && <p><Label en="Collection starts on day"/> {bill.dueDay-4}.</p>}
            <button className="primary" disabled={!valid || busy || bill.day<bill.dueDay-4 || query.isFetching}><Label en="Save record"/></button>
            {message && <p role="status"><Label en={message}/></p>}{error && <p role="alert"><Label en={error}/></p>}
        </form>
    </PaymentDetails>;
}

export default function Deposit(){
    const {submit,message}=usePayments();
    const [posting,setPosting]=useState(false);
    const [notice,setNotice]=useState('');
    const today=new Date(Date.now()+19800000).toISOString().slice(0,10);
    async function post(event){
        event.preventDefault();
        if(posting)return;
        const form=event.currentTarget;
        setPosting(true);
        setNotice('');
        try{
            await submit('/committee/expenses',Object.fromEntries(new FormData(form)));
            form.reset();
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
        <div className="page-title"><h2><Label en="Deposit"/></h2><Link to="/history"><Label en="Receipt history"/></Link></div>
        {receipt && <PaymentDetails bill={receipt}/>}
        {!show?<button className="primary" disabled={!id} onClick={()=>{open(true);setReceipt(null)}}><Label en="Add record"/></button>:<>
            <label className="field"><Label en="Member"/><select value={id} onChange={e=>select(e.target.value)}>
                {members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}
            </select></label>
            {id && <AddRecord key={id} member={id} done={r=>{open(false);setReceipt(r)}}/>}
        </>}
        {people.isError && <p><Label en="Members unavailable"/></p>}
        {!show && user?.role==='Admin' && <details className="card expense" key={committee}>
            <summary><Label hi="खर्च" en="Expense"/></summary>
            <form className="stack" onSubmit={post}>
                <Label hi="खर्च दर्ज करते समय समिति के सभी सक्रिय और निष्क्रिय सदस्यों में बराबर बँटेगा।" en="All members at posting, including inactive members, share this expense equally. Members can see the category and purpose."/>
                <label className="field"><Label hi="राशि" en="Amount (₹)"/><input required name="amount" type="number" min="0.01" step="0.01"/></label>
                <label className="field"><Label hi="तारीख" en="Date"/><input required name="date" type="date" min={today.slice(0,8)+'01'} max={today} defaultValue={today}/></label>
                <label className="field"><Label hi="श्रेणी" en="Category"/><input required name="category" maxLength={160}/></label>
                <label className="field"><Label hi="उद्देश्य" en="Purpose"/><input required name="purpose" maxLength={160}/></label>
                <label className="field"><Label hi="रसीद अपलोड उपलब्ध नहीं है" en="Receipt upload unavailable"/><input type="file" disabled/></label>
                <button className="primary" disabled={posting}><Label en="Post expense"/></button>
                <div role="status"><Label en={notice||message}/></div>
                <Link to="/history?expenses=1"><Label en="Expense History"/></Link>
            </form>
        </details>}
    </div>;
}
