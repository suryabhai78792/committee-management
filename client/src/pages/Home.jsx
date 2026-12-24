import {usePage,useScope} from '../services/queryKeys';
import {useQueryClient} from '@tanstack/react-query';
import {Label} from '../components/Language';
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
import Distribution from './Distribution';
import {FinancialCalculation} from '../components/FinancialCalculation';
import {paymentWindow} from '../utils/paymentWindow';

function CommitteeCards({data:t,expenses=[]}){
    return <>
        <Card icon={Landmark} tone="green" title={<Label hi="कमेटी विवरण" en="Committee Details"/>} value={amount(t.received)}>
            <Link data-report-content="" to="?report=finance" style={{display:'block',color:'inherit',textDecoration:'none'}}>
                <Metrics data={t} labels={{paid:'Total Installment',received:'Total Amount'}} fields={['paid','interest','fine','received']}/>
            </Link>
        </Card>
        <Card icon={HandCoins} tone="orange" title={<Label hi="कमेटी ऋण विवरण" en="Committee Loan Details"/>} value={amount(t.outstanding)}>
            <Link data-report-content="" to="?report=loans" style={{display:'block',color:'inherit',textDecoration:'none'}}>
                <Metrics data={t} fields={['issued','returned','outstanding']}/>
            </Link>
        </Card>
        <Card icon={Coins} title="Committee Expense Details" value={amount(t.expense)}>
            {expenses.map(({date,category,purpose,amount:value},i)=><div className="metric" key={i}>
                <span>{date} · {category} · {purpose}</span><b>{amount(value)}</b>
            </div>)}
            <Metrics data={t} fields={['expense']} labels={{expense:'Total Committee Expense'}}/>
        </Card>
        <Card icon={Wallet} tone="" title={<Label hi="कमेटी बैलेंस" en="Committee Balance"/>} value={amount(t.balance)}>
            <Metrics data={t} labels={{expense:'Total Committee Expense',outstanding:'Remaining Loan',deductions:'Combined Deduction'}} fields={t.deductions!=null
                ?['received',['outstanding','expense','deductions'],'balance']
                :['opening',['received','expense','capital'],['issued','returned','minusLoan'],'liabilities','balance']}/>
            <Link to="?report=distribution">Committee Balance Distribution →</Link>
        </Card>
    </>;
}

function MemberDetails({data:m}){
    const count=m.count??'—';
    const rows=[
        ['paid',`कुल जमा किस्त (${count})`,`Total Installments Paid (${count})`],
        ['interestShare','कुल ब्याज का हिस्सा','Total Interest Share'],
        ['fineShare','कुल फाइन का हिस्सा','Total Fine Share'],
        ['totalAmount','कुल राशि','Total Amount'],
        ['expenseShare','कमेटी खर्च का हिस्सा','Committee Expense Share'],
        ['personal','कुल व्यक्तिगत बैलेंस','Total Personal Balance']
    ];
    return <>
        {rows.map(([key,hi,en])=><div key={key} className={key==='paid'?'metric installment-count':'metric'}>
            <Label hi={hi} en={en}/>
            <b className={key==='personal'?'personal-total':undefined}>{key==='expenseShare' && Number(m[key])>0?'− ':''}{amount(m[key])}</b>
        </div>)}
        {m.totalAmount===null && m.personal!=null && <p role="alert"><Label hi="व्यक्तिगत बैलेंस का मिलान आवश्यक है" en="Personal balance needs reconciliation"/></p>}
    </>;
}

export function PersonalCards({data:m,admin=false}){
    return <>
        {!admin && <Card icon={Calendar} tone="blue next-installment" showValueWhenOpen title={<Label hi="अगली किस्त" en="Next Installment"/>} value={amount(m.payable)}>
            {m.dueAt && <p className="payment-window"><time dateTime={m.dueAt}>{paymentWindow(m.dueAt)}</time></p>}
            {m.nextInstallment
                ? <FinancialCalculation bill={m.nextInstallment} embedded/>
                : m.status==='Paid'
                    ? <p role="status"><Label hi="इस महीने का भुगतान हो चुका है" en="Current month paid"/> · {amount(m.payable)}</p>
                    : !m.settlement && <p className="muted"><Label hi="देय राशि का पूरा विवरण उपलब्ध नहीं है" en="Confirmed calculation details unavailable"/></p>}
            {m.settlement && <p><Label en={m.settlement.status}/> · <Label hi="समायोजन" en="Offset"/> {amount(m.settlement.offset)} · <Label hi="कमी" en="Shortfall"/> {amount(m.settlement.shortfall)}</p>}
            {!m.dueAt && !m.settlement && <p className="muted"><Label hi="देय माह, तिथि और बकाया स्थिति की पुष्टि बाकी है।" en="Due month, date and overdue status await a confirmed schedule."/></p>}
        </Card>}
        <Card icon={User} tone="green member-details" title="Member Balance" value={amount(m.personal)}>
            <MemberDetails data={m}/>
            {m.profitHistory?.some(e=>e.status==='Provisional') && <small><Label hi="लाभ का अंतिम मिलान अवधि पूरी होने पर होगा" en="Includes provisional profit until maturity"/></small>}
        </Card>
        <Card icon={Coins} tone="orange" title={<Label hi="सदस्य ऋण विवरण" en="Member Loan Details"/>} value={amount(m.outstanding)}>
            <Metrics data={m} fields={['issued','returned','outstanding']}
                labels={{issued:'Total Loan',outstanding:'Total Remaining Loan'}}/>
        </Card>
    </>;
}

export default function Home(){
    const {user,sessionId}=useAuth();
    const [params]=useSearchParams();
    const view=params.get('report');
    const report=['finance','loans','members','transactions','distribution'].includes(view);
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
    if(view==='distribution')return <Distribution/>;
    if(report)return <Report view={view}/>;
    const data=summary.data?.dashboard;
    const warning=summary.isError?'Could not confirm summary':summary.isPaused?'Offline · summary may be stale':'';
    if(!data)return <PageState query={summary} subject="summary"/>;
    return <>
        <DashboardPanel key={id} role={user.role}/>
        <div className="stack">
        {warning && <PageState query={summary} subject="Live summary"/>}
        {assessmentError && <p role="alert"><Label en="Monthly assessment pending confirmation"/></p>}
        {user.role==='Member' && data.member && <PersonalCards data={data.member}/>}
        {user.role==='Admin' && <DailyCollection key={id} data={warning?null:data.daily} refresh={summary.refetch}/>}
        <CommitteeCards data={data.committee} expenses={data.expenses}/>
        {data.mature && <p><Label en="Committee matured · Settlement review required"/></p>}
        <small className="muted"><Label hi="— रिकॉर्ड या नियम की पुष्टि बाकी है।" en="— Pending confirmed records or rules."/> {data.warning && <Label hi="कुछ रिकॉर्ड का मिलान बाकी है।" en="Some records require reconciliation."/>}</small>
    </div></>;
}
