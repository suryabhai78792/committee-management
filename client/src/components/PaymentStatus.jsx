import {useState} from 'react';
import {usePayments} from '../services/queryKeys';
import {Label} from './Language';

export default function PaymentStatus(){
    const {row,message,name,retry,dismiss,inspect}=usePayments();
    const [review,setReview]=useState(null);
    if(!row)return message?<p role="alert"><Label en={message}/></p>:null;
    const done=['confirmed','failed'].includes(row.state);
    const body=row.body||{};
    const amount=body.actual??body.amount??body.proposedAmount;
    return <section className="card stack payment-status" data-state={row.state} aria-live="polite"
        style={{marginBottom:12,overflowWrap:'anywhere',gap:8}}>
        <strong><Label en={name||'Financial operation'}/> · <Label en={message}/></strong>
        <small><Label hi="संदर्भ" en="Ref"/> {row.id.slice(-8)} {row.started && new Date(row.started).toLocaleString('en-IN')}</small>
        {done?<button type="button" onClick={dismiss}><Label hi="बंद करें" en="Dismiss"/></button>:
            row.state==='pending' && name && (review===row.id?<div className="stack">
                <span>{body.action} {amount!=null && '₹'+amount} {body.category} {body.purpose} {body.date}</span>
                <small>{body.member||body.requestId||body.targetId||row.path}</small>
                {body.reason && <span>{body.reason}</span>}
                <Label hi="पहले सर्वर पर जाँच होगी। पुष्टि न मिलने पर उसी ID से अनुरोध भेजें।" en="Check the server first. Send the same request only if no receipt is found."/>
                <button type="button" className="primary" onClick={()=>{setReview(null);void retry()}}><Label hi="फिर भेजने की पुष्टि" en="Confirm retry"/> · <Label en={name}/></button>
                <button type="button" onClick={()=>setReview(null)}><Label en="Back"/></button>
            </div>:<button type="button" onClick={()=>setReview(row.id)}><Label hi="फिर भेजने से पहले जाँचें" en="Review retry"/></button>)}
        {!done && <button type="button" onClick={inspect}><Label hi="स्थिति जाँचें" en="Check status"/></button>}
    </section>;
}
