import {Label} from './Language';
import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {useCommittee} from '../context/CommitteeContext';
import {usePage} from '../services/queryKeys';
import api from '../services/api';
import {CorrectionActions,CorrectionAmounts} from './CorrectionReview';
import {compatible,safeDestination,version} from '../../../universal-ui/dashboard.mjs';

export function useBulletins(){
    const query=usePage('/bulletins');
    const [now,tick]=useState(Date.now);
    const rows=query.data?.items;
    useEffect(()=>{
        const update=()=>tick(Date.now());
        const next=rows?.map(n=>n.end).filter(t=>t>now).sort((a,b)=>a-b)[0];
        const timer=next && setTimeout(update,Math.max(0,Math.min(2147483647,next-Date.now()+10)));
        document.addEventListener('visibilitychange',update);
        return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',update)};
    },[rows,now]);
    if(query.isError||query.data?.version!==version)return [];
    return rows.filter(n=>(!n.end||n.end>Date.now())&&
        (n.source==='P01'||(compatible(n)&&safeDestination(n.details))));
}

export function BulletinContent({item}){
    const {id}=useCommittee();
    const [error,setError]=useState('');
    const [busy,working]=useState(false);
    async function read(){
        working(true);
        try{
            await api.post('/bulletins/read',{id:item.id,kind:item.kind,revision:item.revision},
                {headers:{'X-Committee-Id':id}});
        }catch{setError('Refresh to confirm notification status')}
        finally{working(false)}
    }
    return <>
        {item.kind==='correction' && <>
            <strong>{item.memberName} · {item.count}/{item.required} <Label en="approvals"/></strong>
            <CorrectionAmounts row={item}/>
            <small><Label en={item.targetType==='EXPENSE'?'Expense':'Receipt'}/> {item.receipt}</small>
        </>}
        <div className="notice-text">{item.body}</div>
        {item.kind==='correction' && (item.canVote||item.canApply) && <CorrectionActions key={item.revision} row={item}/>}
        <div className="notice-actions">
            {item.kind==='correction' && <Link to={'/history?review='+item.id}><Label en={item.canApply?'Review & apply':'View request'}/></Link>}
            {item.details && <a href={item.details} rel="noreferrer"><Label en="View details"/></a>}
            {!item.canVote&&!item.canApply && <button disabled={busy} type="button" onClick={read}><Label en={item.kind==='correction'?'Mark read':'Dismiss'}/></button>}
        </div>
        {error && <span role="alert"><Label en={error}/></span>}
    </>;
}
