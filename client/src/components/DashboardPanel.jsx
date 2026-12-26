import {useRef,useState} from 'react';
import {usePage,usePayments} from '../services/queryKeys';
import {Label} from './Language';
import {amount} from '../pages/FinancialReport';
import {ads,priorityItems} from './dashboardAds';
import './dashboardPanel.css';
import {BulletinContent,useBulletins} from './BulletinContent';
import {DashboardSurface} from '../universal-ui/DashboardSurface';

function Artwork({slide,open}){
    const src=(!open && slide.ribbon)||slide.image;
    const [failed,setFailed]=useState(null);
    if(src && src!==failed)return <img src={src} alt={slide.alt} draggable={false} onError={()=>setFailed(src)}/>;
    const pig=slide.theme==='piggy';
    return <span className={'ad-scene '+slide.theme} role="img" aria-label={slide.alt}><span className="ad-motion">
        {Array.from({length:12},(_,i)=><i key={i} style={{left:(3+i*8)+'%',animationDelay:-(i*1.31%3.3)+'s',top:(i*37%85)+'%'}}/>)}
        {pig?<svg viewBox="0 0 240 160" aria-hidden="true">
            <defs>
                <radialGradient id="bank" cx=".38" cy=".27" r=".78">
                    <stop stopColor="#ffe2ec"/><stop offset=".56" stopColor="#ff95bb"/><stop offset="1" stopColor="#c33671"/>
                </radialGradient>
            </defs>
            <path d="M56 87q-29 0-18-13t10 4q-4 13-24 2" fill="none" stroke="#fc8ab0" strokeWidth="6"/>
            <path d="M74 104v36h24l5-24h42l6 24h23v-40" fill="#de5784"/>
            <ellipse cx="119" cy="81" rx="77" ry="55" fill="url(#bank)"/>
            <path d="M85 41q18-6 39-5" fill="none" stroke="#762148" strokeWidth="5" strokeLinecap="round"/>
            <path d="M143 54q-11-54 20-28l13 16" fill="url(#bank)"/>
            <circle cx="167" cy="67" r="5" fill="#411834"/>
            <ellipse cx="193" cy="87" rx="19" ry="16" fill="#ffafc7" stroke="#ee6491" strokeWidth="4"/>
            <path d="M189 83v8m10-8v8" stroke="#a93060" strokeWidth="4" strokeLinecap="round"/>
            <circle cx="105" cy="17" r="14" stroke="#ffed99" strokeWidth="4" fill="#eca32b"/>
        </svg>:<><span className="coin-pile">{Array.from({length:40},(_,i)=>
            <i key={i} style={{left:(i*31%96)+'%',bottom:(i*17%39+28*Math.sin((i*31%96)*Math.PI/96))+'%',transform:'rotate('+i*47+'deg) scaleX('+(0.45+i%5/8)+')'}}/>)}</span>
            {open && <span className="ad-shine"><Label hi="आपकी बचत • आपकी कमेटी" en="Your savings • Your committee"/></span>}</>}
    </span></span>;
}

function Approval({item,onConfirmed}){
    const touch=useRef(null);
    const {submit}=usePayments();
    const [busy,setBusy]=useState(false),[error,setError]=useState('');
    async function approve(){
        setBusy(true);
        setError('');
        try{
            await submit('/loans/vote',{requestId:item.id});
            onConfirmed(item.id);
        }catch(e){setError(e.response?.data?.message||'Check vote confirmation')}
        finally{setBusy(false)}
    }
    return <>
        <strong>{item.name} · {amount(item.amount)} · {item.votes}/{item.required}</strong>
        <button type="button" className="primary" disabled={busy}
            onPointerDown={e=>{touch.current={x:e.clientX,y:e.clientY}}}
            onPointerMove={e=>{
                const p=touch.current;
                if(p && Math.hypot(e.clientX-p.x,e.clientY-p.y)>12)touch.current=null;
            }}
            onPointerCancel={()=>touch.current=null}
            onClick={e=>{
                if(e.detail && !touch.current)return;
                touch.current=null;
                void approve();
            }}><Label en="Approve"/></button>
        {error && <span role="alert">{error}</span>}
    </>;
}

export default function DashboardPanel({role}){
    const announcements=useBulletins();
    const query=usePage('/loans/overview',{},role==='Member');
    const [confirmed,remember]=useState([]);
    const ranked=priorityItems(role,query.data?.notices,announcements)
        .filter(n=>n.kind!=='vote' || !confirmed.includes(n.id));
    return <DashboardSurface ranked={ranked} ads={ads} Artwork={Artwork}
        renderTitle={item=>item.kind==='vote'?<Label hi="ऋण स्वीकृति अनुरोध" en="Loan approval request"/>:item.title}
        renderItem={item=>item.kind==='vote'
            ?<Approval key={item.id} item={item} onConfirmed={id=>remember(ids=>[...ids,id])}/>
            :<BulletinContent key={item.id} item={item}/>}/>;
}
