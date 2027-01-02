import {useEffect,useRef,useState} from 'react';
import api from '../services/api';

export default function Invitations(){
    const [items,setItems]=useState([]),[visible,show]=useState(null),[message,setMessage]=useState('');
    const seq=useRef(0);
    async function load(){
        const ticket=++seq.current;
        show(null);setMessage('');
        try{
            const {data}=await api.get('/account/invitations');
            if(ticket===seq.current)setItems(data.items);
        }catch{if(ticket===seq.current)setMessage('Membership invitations unavailable.')}
    }
    useEffect(()=>{
        const hide=()=>{seq.current++;show(null)};
        const focus=()=>{if(document.hidden)hide();else void load()};
        void load();
        document.addEventListener('visibilitychange',focus);
        window.addEventListener('pagehide',hide);
        window.addEventListener('offline',hide);
        return ()=>{seq.current++;document.removeEventListener('visibilitychange',focus);
            window.removeEventListener('pagehide',hide);window.removeEventListener('offline',hide)};
    },[]);
    useEffect(()=>{
        if(!items.length)return;
        const timer=setTimeout(()=>{
            seq.current++;show(null);
            setItems(rows=>rows.filter(r=>Date.parse(r.expires)>Date.now()));
        },Math.max(0,Math.min(...items.map(r=>Date.parse(r.expires)))-Date.now()));
        return ()=>clearTimeout(timer);
    },[items]);
    async function respond(row,action){
        const ticket=++seq.current;
        show(null);setMessage('');
        try{
            const {data}=await api.post('/account/invitations/'+action,{request:row.request,consent:action!=='reject',
                ...(action==='accept'?{committee:row.committee,admin:row.admin,adminId:row.adminId,amount:row.amount}:{})});
            if(ticket!==seq.current)return;
            if(action==='accept'){
                setItems(rows=>rows.filter(r=>r!==row));setMessage('Membership accepted.');
                window.dispatchEvent(new Event('committee:list'));
            }else if(action==='reject'){setItems(rows=>rows.filter(r=>r!==row));setMessage('Request rejected.')}
            else if(!document.hidden&&Date.parse(data.expires)>Date.now())show({request:row.request,code:data.code});
        }catch{if(ticket===seq.current)setMessage('Request unavailable or expired. Refresh invitations.')}
    }
    return <section className="card stack membership-inbox">
        <strong>Membership invitations</strong>
        <button type="button" onClick={load}>Refresh invitations</button>
        {message&&<span role="status">{message}</span>}
        {items.map(r=><article key={r.request} className="stack" style={{overflowWrap:'anywhere'}}>
            <b>{r.committee}</b><span>Admin · {r.admin} ({r.adminId})</span>
            <span>Monthly installment ₹{r.amount} · Expires {new Date(r.expires).toLocaleTimeString()}</span>
            {r.direct?<><small>स्वीकार करने पर आपका नाम और Global ID इस Admin को दिखेंगे। Accept to join at the displayed monthly installment and share your name and Global ID.</small>
                <button type="button" className="primary" onClick={()=>respond(r,'accept')}>Accept invitation</button></>:<>
            <small>Reveal only if you agree to share your name and Global ID with this Admin. Share this membership OTP only to join the displayed committee at this amount. Never use it for login, recovery or payments.</small>
            {visible?.request===r.request?<><strong>Membership OTP · {visible.code}</strong>
                <button type="button" onClick={()=>show(null)}>Hide OTP</button></>:
                <button type="button" className="primary" onClick={()=>respond(r,'reveal')}>I consent · Show membership OTP</button>}</>}
            <button type="button" onClick={()=>respond(r,'reject')}>Reject Request</button>
        </article>)}
    </section>;
}
