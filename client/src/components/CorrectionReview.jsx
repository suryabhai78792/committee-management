import {Expandable} from './Language';
import {useAuth} from '../context/AuthContext';
import {Label,useText} from './Language';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {useCommittee} from '../context/CommitteeContext';
import {usePage,useScope,usePayments} from '../services/queryKeys';
import api from '../services/api';
import {amount} from '../pages/FinancialReport';

export function CorrectionActions({row}){
    const {submit}=usePayments();
    const [decision,choose]=useState(null),[busy,work]=useState(false),[message,say]=useState('');
    async function send(){
        if(busy||!decision)return;
        work(true);
        try{
            const {action,...rest}=decision;
            const path=action==='apply'?'apply':action==='cancel'?'cancel':'decision';
            const payload=path==='apply'?{...rest,confirm:true}:path==='cancel'?{...rest,reason:'Cancelled by submitting Admin'}:decision;
            const data=await submit('/corrections/'+row._id+'/'+path,payload);
            choose(null);
            say(data.notice||data.state);
        }catch(e){
            say(e.response?.data?.message||'Confirmation unavailable. Retry the same action.');
            if(e.response?.status<500)choose(null);
        }finally{work(false)}
    }
    const button=(action,label)=><button type="button" className="primary" onClick={()=>{
        say('');
        choose({action,revision:row.revision,operationId:crypto.randomUUID()});
    }}><Label en={label}/></button>;
    return <div className="correction-actions">
        {decision?<><button type="button" className="primary" disabled={busy} onClick={send}><Label en={'Confirm '+decision.action}/></button>
            <button type="button" disabled={busy} onClick={()=>choose(null)}><Label en="Back"/></button></>:<>
            {row.canVote && <>{button('approve','Approve')}{button('reject','Reject')}</>}
            {row.canApply && button('apply','Apply correction')}
            {row.canCancel && button('cancel','Cancel request')}
        </>}
        {message && <span role="status">{message}</span>}
    </div>;
}

export function CorrectionAmounts({row}){
    return <strong>{row.category.replaceAll('_',' ')} · {amount(row.original.amount)} → {amount(row.proposal)} · {row.delta.startsWith('-')?'':'+'}{amount(row.delta)}</strong>;
}

export function CorrectionRequest({record,expense=false}){
    const text=useText(true);
    const {submit}=usePayments();
    const {id}=useCommittee();
    const {user}=useAuth();
    const session=useScope()[3];
    const [preview,setPreview]=useState(null),[busy,work]=useState(false),[status,say]=useState('');
    const date=expense?record.date:record.receipt?.month;
    if(user?.role!=='Admin'||date?.slice(0,7)!==new Date(Date.now()+19800000).toISOString().slice(0,7))return null;
    async function send(e){
        e.preventDefault();
        if(busy)return;
        const {reason,category,proposal}=Object.fromEntries(new FormData(e.currentTarget));
        const data={targetType:expense?'EXPENSE':'DEPOSIT',targetId:expense?record.id:record._id,
            category,proposedAmount:proposal,sourceRevision:record.appliedCorrections?.length||0};
        const config={headers:{'X-Committee-Id':id},financialSession:session};
        work(true);
        try{
            if(!preview){
                const result=await api.post('/corrections/preview',data,config);
                setPreview({...result.data,body:{...data,reason,operationId:crypto.randomUUID()}});
                say('');
                return;
            }
            await submit('/corrections',preview.body);
            say('Pending Member votes. No financial entry changed.');
        }catch(error){say(error.response?.data?.message||'Check history before retrying the same action')}
        finally{work(false)}
    }
    return <Expandable className="card"><summary><Label hi="सुधार का अनुरोध" en={expense?'Correct expense':'Correct receipt'}/></summary>
        <form className="stack" onSubmit={send} onChange={()=>{setPreview(null);say('')}}>
            <fieldset className="stack" style={{minWidth:0,border:0,padding:0}} disabled={busy||status.startsWith('Pending')}>
                <label className="field"><Label en="Category"/><select name="category">
                    {(expense?['EXPENSE']:['INSTALLMENT','INTEREST','FINE','PRINCIPAL_REPAYMENT']).map(k=>
                        <option key={k} value={k}>{text(k==='INTEREST'?'Current interest (excludes arrears)':k.replaceAll('_',' '))}</option>)}
                </select></label>
                <label className="field"><Label hi="इस मद की सही राशि" en="Correct component amount (₹)"/><input name="proposal" inputMode="decimal" pattern="[0-9]{1,12}([.][0-9]{1,2})?" required/></label>
                <label className="field"><Label en="Reason"/><textarea name="reason" maxLength={500} required/></label>
                {preview && <div><Label en="Component"/> {amount(preview.original.amount)} → {amount(preview.proposal)}<br/>
                    <Label en="Total"/> {amount(preview.original.total)} → {amount(preview.original.afterTotal)}<br/>
                    <Label en="Projected cash"/> {amount(preview.available)} · <Label hi={preview.eligible+' में से '+preview.required+' स्वीकृतियाँ आवश्यक'} en={preview.required+' of '+preview.eligible+' approvals required'}/></div>}
                <button className="primary"><Label en={preview?'Submit request':'Preview correction'}/></button>
            </fieldset>
            <span role="status"><Label en={status}/></span>
            <Link to="/history?review=all"><Label en="Request history"/></Link>
        </form>
    </Expandable>;
}

export function CorrectionReview({selected}){
    const query=usePage('/corrections');
    const rows=query.data?.rows.filter(r=>selected==='all'||r._id===selected);
    return <div className="stack">
        <Link to="/history"><Label en="← Receipt history"/></Link>
        <h2><Label hi="वित्तीय सुधार" en="Financial corrections"/></h2>
        {rows?.map(r=><article key={r._id} className="card stack" style={{overflowWrap:'anywhere'}}>
            <strong>{r.memberName} · {r.state.replaceAll('_',' ')}</strong>
            <small><Label en={r.targetType==='EXPENSE'?'Expense':'Receipt'}/> {r.receipt}</small>
            {r.original?<><CorrectionAmounts row={r}/>
                <div><Label en="Total"/> {amount(r.original.total)} → {amount(r.original.afterTotal)}</div>
                <div>{r.count}/{r.required} <Label en="approvals"/> · {r.eligible} <Label en="Eligible"/> · {r.rejected} <Label en="Rejected"/></div>
            </>:<div><Label hi="पिछली समीक्षा" en="Earlier review"/> · {r.proposal}</div>}
            <div><Label en="Reason"/> · {r.reason}</div>
            {r.canApply && <Label hi="मंजूरी मिल गई है। राशि और कारण जाँचकर ही सुधार लागू करें।" en="Approved. Check the amount and reason before applying."/>}
            {r.notice && <p>{r.notice}</p>}
            {r.adjustment && <div><Label en="Adjustment"/> {r.adjustment} · {amount(r.delta)}</div>}
            <small>{r.requester && <><Label hi="प्रस्तुतकर्ता" en="Submitted by"/> {r.requester} · </>}{new Date(r.createdAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</small>
            <CorrectionActions key={r.revision} row={r}/>
            {r.audit && <Expandable><summary><Label en="Audit history"/></summary>{r.audit.map(e=><p key={e.id}>{e.action} · {e.actor} · {new Date(e.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</p>)}</Expandable>}
        </article>)}
        {!rows?.length && <p><Label en={query.isLoading?'Loading…':query.isError?'Review unavailable':'No matching requests'}/></p>}
    </div>;
}
