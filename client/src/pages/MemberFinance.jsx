import {Label} from '../components/Language';
import {useState} from 'react';
import {usePage,usePayments} from '../services/queryKeys';
import {amount} from './FinancialReport';
import {PersonalCards} from './Home';

export default function MemberFinance({detail,close}){
    const member=detail.member.id;
    const query=usePage('/loans/overview',{member});
    const {submit,message}=usePayments();
    const [value,set]=useState('');
    const [error,fail]=useState('');
    const [busy,working]=useState(false);
    const {info,personal,rate}=query.data||{};
    const request=info?.request;
    const active=!value || Number(value)===Number(request?.amount);
    async function post(path,body){
        if(busy)return;
        working(true);fail('');
        try{await submit(path,body);set('')}
        catch(e){fail(e.response?.data?.message||'Check confirmation before retrying')}
        finally{working(false)}
    }
    return <div className="stack loan-actions">
        <button className="primary" onClick={close}><Label en="← Members"/></button>
        <h2>{detail.member.name}</h2>
        {personal?<><PersonalCards data={personal} rate={rate} admin/>
            <section className="card stack">
                <h3><Label hi="ऋण स्वीकृति · वर्ष" en="Loan approval · Year"/> {info.year}</h3>
                <p><Label en="Limit"/> {amount(info.limit)} · <Label en="Eligible"/> {amount(info.eligible)}</p>
                {info.reason && <p>{info.reason}</p>}
                <form className="stack" onSubmit={e=>{e.preventDefault();void post('/loans/request',{member,amount:value})}}>
                    <label className="field"><Label en="Loan amount"/><input required type="number" step="0.01" min="0.01" max={info.eligible}
                        value={value} onChange={e=>set(e.target.value)}/></label>
                    <button className="primary" disabled={busy||!!info.reason||!info.voters}><Label en="Request Loan Approval"/></button>
                </form>
                {!info.voters && <p><Label en="No eligible voters"/></p>}
                {request && <p>{amount(request.amount)} · {request.votes}/{info.required} <Label en="approvals"/>
                    {!request.valid && <Label hi="सदस्यता बदली है। पुनः अनुरोध करें।" en="Request again after membership change"/>}</p>}
                <button className="primary" disabled={busy||!active||!request?.ready}
                    onClick={()=>post('/loans',{member,requestId:request.id,amount:request.amount})}><Label en="Distribute Loan"/></button>
                <p role="status">{error||message}</p>
            </section>
        </>:<p>{query.error?.response?.data?.message||'Checking eligibility…'}</p>}
        <h3><Label en="Loan history"/></h3>
        {detail.loans?.map(l=><div className="card" key={l._id}>
            {new Date(l.issuedAt).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})} · {amount(l.principal)} · <Label en="Returned"/> {amount(l.repaid)}
        </div>)}
    </div>;
}
