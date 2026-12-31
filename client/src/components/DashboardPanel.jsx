import {useRef,useState} from 'react';
import {usePage,usePayments} from '../services/queryKeys';
import {Label} from './Language';
import {amount} from '../pages/FinancialReport';
import {ads,priorityItems} from './dashboardAds';
import './dashboardPanel.css';
import {BulletinContent,useBulletins} from './BulletinContent';
import {DashboardSurface} from '../universal-ui/DashboardSurface';
import NameRequest from './NameRequest';

function Artwork({slide,open}){
    const src=(!open && slide.ribbon)||slide.image;
    const [failed,setFailed]=useState(null);
    if(src && src!==failed)return <img src={src} alt={slide.alt} draggable={false} onError={()=>setFailed(src)}/>;
    // Existing approved campaign identifiers remain compatible with the new artwork.
    const ledger=slide.theme==='piggy'||slide.theme==='ledger';
    return <span className={'ad-scene '+(ledger?'ledger':'records')} role="img" aria-label={slide.alt}>
        <span className="ad-motion">
            {open&&<span className="ad-copy">
                <span className="ad-kicker">{ledger?'INSTALLMENTS':'COMMITTEE'}</span>
                <Label hi={ledger?'हर किस्त का सही हिसाब':'आपकी बचत, आपकी कमेटी'}
                       en={ledger?'Track every installment':'Your savings, your committee'}/>
            </span>}
            <svg className="ad-book" viewBox="0 0 190 178" aria-hidden="true">
                <defs>
                    <linearGradient id="paper" x2=".3" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#ddecff"/></linearGradient>
                    <linearGradient id="cover" x2=".9" y2="1"><stop stopColor={ledger?'#82f3dc':'#b8acff'}/><stop offset="1" stopColor={ledger?'#0c938a':'#6850ed'}/></linearGradient>
                    <linearGradient id="stamp" x2=".6" y2="1"><stop stopColor="#fff4ae"/><stop offset="1" stopColor="#ffad47"/></linearGradient>
                </defs>
                <g transform="rotate(-10 95 86)">
                    <rect x="26" y="25" width="127" height="137" rx="16" fill="#10174a" opacity=".45"/>
                    <rect x="26" y="19" width="127" height="137" rx="16" fill="url(#cover)"/>
                    <rect x="37" y="16" width="122" height="133" rx="13" fill="url(#paper)"/>
                    <path d="M50 16h96q13 0 13 13v21H37V29q0-13 13-13" fill="url(#cover)"/>
                    {[61,98,135].map(x=><path key={x} d={'M'+x+' 11v16'} stroke="#293469" strokeWidth="8" strokeLinecap="round"/>)}
                    {ledger?Array.from({length:12},(_,i)=><rect key={i} x={51+i%4*25} y={62+Math.floor(i/4)*25} width="17" height="17" rx="5" fill={i===5?'#10a68e':'#bbd9e9'}/>):<>
                        <path d="M52 69h50m-50 13h31" stroke="#8086ca" strokeWidth="6" strokeLinecap="round"/>
                        {[17,32,24,46,57].map((h,i)=><rect key={i} x={52+i*18} y={133-h} width="12" height={h} rx="4" fill="url(#cover)"/>)}
                    </>}
                </g>
                <circle cx="143" cy="136" r="31" fill="#202956" opacity=".25"/>
                <circle cx="143" cy="130" r="30" fill="url(#stamp)" stroke="#fff3be" strokeWidth="3"/>
                <path d="m129 130 10 10 18-21" fill="none" stroke="#463074" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
        </span>
    </span>;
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

export function PublicPanel(){
    return <DashboardSurface ranked={[]} ads={ads} Artwork={Artwork}/>;
}

export default function DashboardPanel({role}){
    const announcements=useBulletins();
    const name=usePage('/committee/name-requests',{},role==='Member').data?.request;
    const query=usePage('/loans/overview',{},role==='Member');
    const [confirmed,remember]=useState([]);
    const ranked=priorityItems(role,query.data?.notices,announcements)
        .filter(n=>n.kind==='vote'?!confirmed.includes(n.id):n.kind==='promotion'||n.canVote||n.canApply);
    if(name&&!name.voted)ranked.unshift({id:name.id,kind:'name',title:'Committee Name Change'});
    return <DashboardSurface ranked={ranked} ads={ads} Artwork={Artwork}
        renderTitle={item=>item.kind==='vote'?<Label hi="ऋण स्वीकृति अनुरोध" en="Loan approval request"/>:item.title}
        renderItem={item=>item.kind==='name'?<NameRequest admin={false}/>:item.kind==='vote'
            ?<Approval key={item.id} item={item} onConfirmed={id=>remember(ids=>[...ids,id])}/>
            :<BulletinContent key={item.id} item={item}/>}/>;
}
