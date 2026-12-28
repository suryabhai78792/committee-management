import {useState} from 'react';
import {Link} from 'react-router-dom';
import {MessageCircle} from 'lucide-react';
import {usePage} from '../services/queryKeys';
import {useCommittee} from '../context/CommitteeContext';
import {Label} from '../components/Language';
import {CorrectionAmounts} from '../components/CorrectionReview';
import api from '../services/api';

export default function Notifications(){
    const history=usePage('/bulletins',{history:'1'});
    const {id}=useCommittee();
    const [error,setError]=useState(false);
    async function mark({kind,id:notice,revision}){
        setError(false);
        try{
            await api.post('/bulletins/read',{id:notice,revision,kind},{headers:{'X-Committee-Id':id}});
            await history.refetch();
        }catch{setError(true)}
    }
    return <div className="stack">
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
            <h2><Label hi="सूचनाएँ" en="Notifications"/></h2>
            <Link to="/messages" aria-label="Messages" style={{padding:12}}><MessageCircle/></Link>
        </div>
        {(error||history.isError)&&<p role="alert"><Label hi="सूचनाएँ अपडेट नहीं हुईं" en="Notifications could not be updated"/></p>}
        {history.data?.items.length===0&&<p><Label hi="कोई सूचना नहीं" en="No notifications"/></p>}
        {history.data?.items.map(n=><article className="card stack" key={n.kind+n.id} style={{overflowWrap:'anywhere'}}>
            <strong>{n.title}</strong><div>{n.body}</div>
            {n.kind==='correction'&&<CorrectionAmounts row={n}/>}
            {n.createdAt&&<time>{new Date(n.createdAt).toLocaleString('en-IN')}</time>}
            {n.readAt?<small><Label hi="पढ़ा गया" en="Read"/></small>:
                <button onClick={()=>mark(n)}><Label hi="पढ़ा हुआ चिह्नित करें" en="Mark read"/></button>}
        </article>)}
    </div>;
}
