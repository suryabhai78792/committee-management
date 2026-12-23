import {usePage,useScope} from '../services/queryKeys';
import {useQueryClient} from '@tanstack/react-query';
import {Label,LanguageSetting} from '../components/Language';
import {Wallet,Landmark,Coins,User,Calendar,HandCoins} from 'lucide-react';
import {useEffect,useState} from 'react';
import api from '../services/api';
import {useCommittee} from '../context/CommitteeContext';
import {Card,PageState} from '../components/UI';
import {useAuth} from '../context/AuthContext';
import {Link,useSearchParams} from 'react-router-dom';
import {Report,Metrics,amount} from './FinancialReport';
import DailyCollection from '../components/DailyCollection';
import DashboardPanel from '../components/DashboardPanel';
import ProfitHistory from '../components/ProfitHistory';
import {FinancialCalculation} from '../components/FinancialCalculation';

function CommitteeCards({data:t}){
    return <>
        <Card icon={Landmark} tone="green" title={<Label hi="कमेटी विवरण" en="Committee Details"/>} value={amount(t.received)}>
            <Link to="?report=finance" style={{display:'block',color:'inherit',textDecoration:'none'}}>
                <Metrics data={t} fields={[['paid','interest','fine','received'],'expense','capital']}/>
                <span className="report-link"><Label hi="मासिक वित्तीय रिपोर्ट" en="Monthly Financial Report"/> →</span>
            </Link>
        </Card>
        <Card icon={HandCoins} tone="orange" title={<Label hi="कमेटी ऋण विवरण" en="Committee Loan Details"/>} value={amount(t.outstanding)}>
            <Link to="?report=loans" style={{display:'block',color:'inherit',textDecoration:'none'}}>
                <Metrics data={t} fields={['issued','returned','outstanding']}/>
                <span className="report-link"><Label hi="मासिक ऋण रिपोर्ट" en="Monthly Loan Report"/> →</span>
            </Link>
        </Card>
        <Card icon={Wallet} tone="" title={<Label hi="कमेटी बैलेंस" en="Committee Balance"/>} value={amount(t.balance)}>
            <Metrics data={t} fields={['opening',['received','expense','capital'],['issued','returned','minusLoan'],'liabilities','balance']}/>
        </Card>
    </>;
}

export function PersonalCards({data:m,rate,admin=false}){
    return <>
        {!admin && <Card icon={Calendar} tone="blue next-installment" title={<Label hi="अगली किस्त" en="Next Installment"/>} value={amount(m.payable)}>
            {m.dueAt && <p>{m.nextMonth} · <Label hi="देय तिथि" en="Due date"/> <time dateTime={m.dueAt}>{new Date(m.dueAt).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})}</time> · <Label en={m.status}/></p>}
            {rate!=null && <small><Label en="Monthly interest rate"/> {rate}%</small>}
            {m.nextInstallment
                ? <FinancialCalculation bill={m.nextInstallment} embedded/>
                : m.status==='Paid'
                    ? <p role="status"><Label hi="इस महीने का भुगतान हो चुका है" en="Current month paid"/> · {amount(m.payable)}</p>
                    : !m.settlement && <p className="muted"><Label hi="देय राशि का पूरा विवरण उपलब्ध नहीं है" en="Confirmed calculation details unavailable"/></p>}
            {m.settlement && <p>{m.settlement.status} · <Label en="Offset"/> {amount(m.settlement.offset)} · <Label en="Shortfall"/> {amount(m.settlement.shortfall)}</p>}
            {!m.dueAt && !m.settlement && <p className="muted"><Label hi="देय माह, तिथि और बकाया स्थिति की पुष्टि बाकी है।" en="Due month, date and overdue status await a confirmed schedule."/></p>}
        </Card>}
        <Card icon={User} tone="green" title={<Label hi="सदस्य विवरण" en="Member Details"/>} value={amount(m.personal)}>
            <Metrics data={m} fields={['count','paid','interestShare','fineShare','expenseShare','personal']}/>
            {m.profitHistory?.some(e=>e.status==='Provisional') && <small><Label hi="लाभ का अंतिम मिलान अवधि पूरी होने पर होगा" en="Includes provisional profit until maturity"/></small>}
            <ProfitHistory items={m.profitHistory}/>
        </Card>
        <Card icon={Coins} tone="orange" title={<Label hi="सदस्य ऋण विवरण" en="Member Loan Details"/>} value={amount(m.outstanding)}>
            <Metrics data={m} fields={['issued','returned','charge']} labels={{issued:'Total Loan Taken'}}/>
            <div className="metric"><span><Label en="Monthly interest rate"/></span><b>{rate==null?'—':rate+'%'}</b></div>
            <progress style={{width:'100%'}} aria-label="Loan repaid" max="100" value={m.progress}/>
            <small><Label hi={m.progress+'% चुकाया · '+m.left+'% शेष'} en={m.progress+'% repaid · '+m.left+'% remaining'}/></small>
            <Metrics data={m} fields={['outstanding']}/>
        </Card>
    </>;
}

export default function Home(){
    const {user,sessionId}=useAuth();
    const [params]=useSearchParams();
    const view=params.get('report');
    const report=['finance','loans','members','transactions'].includes(view);
    const summary=usePage('/summary',{},!report);
    const client=useQueryClient();
    const scope=useScope();
    const {id}=useCommittee();
    const period=summary.data?.dashboard?.period;
    const [assessmentError,assess]=useState(false);
    useEffect(()=>{
        if(user.role!=='Admin' || !period)return;
        let live=true;
        const operationId='monthly-assessment-'+period;
        const confirmation=[...scope,'/operations/'+operationId,{}];
        const config={headers:{'X-Committee-Id':id},financialSession:sessionId,
            financialGuard:()=>live && api.defaults.headers.common['X-Committee-Id']===id};
        async function sync(){
            if(client.getQueryData(confirmation)===true)return;
            try{
                const {status,data}=await api.get('/operations/'+operationId,{...config,validateStatus:n=>n===200||n===404});
                if(status===404 && data?.confirmed===false)await api.post('/assessments',{period,operationId},config);
                else if(data?.confirmed!==true)throw Error('Unknown assessment outcome');
                if(live && config.financialGuard() && localStorage.getItem('committee_session_id')===sessionId){
                    client.setQueryData(confirmation,true);
                    assess(false);
                }
            }catch{if(live)assess(true)}
        }
        void sync();
        window.addEventListener('online',sync);
        return ()=>{live=false;window.removeEventListener('online',sync)};
    },[id,period,user.role,sessionId]);
    if(report)return <Report view={view}/>;
    const data=summary.data?.dashboard;
    const warning=summary.isError?'Could not confirm summary':summary.isPaused?'Offline · summary may be stale':'';
    if(!data)return <PageState query={summary} subject="summary"/>;
    return <>
        <DashboardPanel key={id} role={user.role}/>
        <div className="stack">
        <div className="welcome"><div><small><Label en="Good day,"/></small><h2>{user.name}</h2></div><span className="pill">{user.role}</span></div>
        {warning && <PageState query={summary} subject="Live summary"/>}
        {assessmentError && <p role="alert"><Label en="Monthly assessment pending confirmation"/></p>}
        {user.role==='Member' && data.member && <PersonalCards data={data.member} rate={data.rate}/>}
        {user.role==='Admin' && <DailyCollection key={id} data={warning?null:data.daily} refresh={summary.refetch}/>}
        <CommitteeCards data={data.committee}/>
        {user.role==='Member' && <details className="card"><summary><Label en="Settings"/></summary><LanguageSetting/></details>}
        {data.mature && <p><Label en="Committee matured · Settlement review required"/></p>}
        <small className="muted"><Label hi="— रिकॉर्ड या नियम की पुष्टि बाकी है।" en="— Pending confirmed records or rules."/> {data.warning && <Label hi="कुछ रिकॉर्ड का मिलान बाकी है।" en="Some records require reconciliation."/>}</small>
    </div></>;
}
