import {Link,useSearchParams} from 'react-router-dom';
import {usePage} from '../services/queryKeys';
import {Card,FinancialTable,PageState} from '../components/UI';
import './financialReport.css';
import {Label} from '../components/Language';
import {NestedCalculation} from '../components/FinancialCalculation';
const hindi={deductions:'− कुल कटौती',count:'जमा किस्तों की संख्या',paid:'कुल जमा किस्त',interest:'कुल ब्याज प्राप्त',fine:'कुल फाइन प्राप्त',
    received:'कुल प्राप्त राशि',issued:'कुल ऋण',returned:'कुल ऋण वापसी',outstanding:'कुल शेष ऋण',
    opening:'प्रारंभिक राशि',minusLoan:'− शेष ऋण',liabilities:'− देनदारियाँ',balance:'उपलब्ध कमेटी बैलेंस',
    installment:'मासिक किस्त',basis:'माह का प्रारंभिक ऋण',charge:'मासिक ब्याज',previous:'पिछला बकाया ब्याज',
    fineDue:'विलंब शुल्क',payable:'कुल देय',interestShare:'ब्याज लाभांश',fineShare:'फाइन लाभांश',personal:'कुल व्यक्तिगत बैलेंस'};

Object.assign(hindi,{expense:'− खर्च',expenseShare:'− खर्च का हिस्सा',capital:'खर्च के बाद पूँजी'});
const labels={
    deductions:'− Total deductions',
    expense:'− Expense',expenseShare:'− Expense Share',capital:'Capital after expenses',
    count:'Installments paid',previous:'Previous unpaid interest',
    paid:'Total Installment Paid',interest:'Total Interest Received',fine:'Total Fine Received',
    received:'Total Received',issued:'Total Loan Distributed',returned:'Total Loan Returned',
    outstanding:'Total Outstanding Loan',minusLoan:'− Outstanding Loan',opening:'Opening cash',
    liabilities:'− Liabilities',balance:'Available Committee Balance',basis:'Opening principal',
    charge:'Monthly interest due',installment:'Monthly installment',fineDue:'Fine due',
    payable:'Total payable',interestShare:'Interest Profit Share',fineShare:'Fine Profit Share',
    personal:'Total Personal Balance',net:'Monthly Remaining Amount',old:'Old Loan',
    remaining:'Remaining Old Loan',due:'Total Due'
};
import {amount} from '../universal-ui/utils/formatAmount';
export {amount};
// An array within fields ends with the server subtotal carried to the outer rows.
export function Metrics({data,fields,labels:custom={},finalAmountKey}){
    const item=k=>({key:k,hi:custom[k]==='New Loan'?'नया ऋण':hindi[k],en:custom[k]||labels[k],
        value:data[k==='minusLoan'?'outstanding':k]});
    function ordinary({key,hi,en,value}){
        return <div className="metric" key={key}>
            <Label hi={hi} en={en}/><b className={key===finalAmountKey?"home-final-amount":undefined}>{key==='count'?value??'—':amount(value)}</b>
        </div>;
    }
    return fields.map(field=>{
        if(!Array.isArray(field))return ordinary(item(field));
        const group=field.map(item);
        if(group.some(row=>row.value==null))return group.map(ordinary);
        const subtotal=group.at(-1);
        return <NestedCalculation key={subtotal.key} embedded rows={group.slice(0,-1)} subtotal={subtotal}/>;
    });
}
const months=Array.from({length:12},(_,i)=>new Date(2000,i,1).toLocaleString('en-IN',{month:'long'}));
const financial=['paid','interest','fine','returned','received','issued','expense','net'];
const loans=['old','returned','remaining','issued','outstanding'];
const financialSummary=[['paid','interest','fine','returned','received'],'issued','expense','net'];
const loanSummary=[['old','returned','remaining'],'issued','outstanding'];
const details=['paid','old','returned','issued','outstanding','charge','fine','due','received','date','status','expense'];
const titles={returned:'Loan Repayment',issued:'New Loan',date:'Payment Date',status:'Payment Status',paid:'Installment Paid'};
const link=(report,year,month)=>'?report='+report+'&year='+year+'&month='+month;

import {reportMonths} from '../utils/reportMonths';
export function Report({view}){
    const [params,set]=useSearchParams();
    const now=new Date(Date.now()+19800000);
    const year=/^[1-9]\d{3}$/.test(params.get('year'))?Number(params.get('year')):now.getUTCFullYear();
    const month=/^([1-9]|1[0-2])$/.test(params.get('month'))?Number(params.get('month')):now.getUTCMonth()+1;
    const events=view==='transactions',member=view==='members',loan=view==='loans'||events;
    const query=usePage('/summary',{year,month,...(member?{report:'committee'}:{})});
    const data=query.data?.dashboard;
    const report=data?.report;
    const selected=report?.annual[month-1];
    const fields=member?details:loan?loans:financial;
    const title=loan?'Monthly Loan':'Monthly Financial';
    const rows=member?report?.members:reportMonths(report,loan);
    const rate=report?.rates?.[month-1];
    const names={...labels,...titles,...(loan?{remaining:"Total Loan",outstanding:"Remaining Loan"}:{}),expense:member?'Expense Share':labels.expense,paid:member?'Monthly Installment':titles.paid,fine:member?'Fine':labels.fine,
        charge:rate==null?'Interest due':'Interest at '+rate+'%'};
    function cells(row,total=false){
        return fields.map(k=><td key={k} style={{whiteSpace:'nowrap',color:k==='issued'?'#a54219':k==='received'?'#107552':undefined}}>
            {k==='status'&&row[k]?<Label en={row[k]}/>:['date','status'].includes(k)?row[k]||'—':total && loan && k==='remaining'?'—':amount(row[k])}
        </td>);
    }
    return <div className="stack financial-report">
        {report&&query.readOnly&&<small><Label en="Last saved report" hi="सहेजी गई रिपोर्ट"/></small>}
        <Link replace to={events?link('loans',year,month):member?link('finance',year,month):'/'}>← <Label en={events?'Monthly Loan Report':member?'Monthly Financial Report':'Dashboard'}/></Link>
        <h2>{events?<Label hi="ऋण लेनदेन" en="Loan transactions"/>:<Label en={member?'Member-wise Financial Details':title+' Details'}/>}</h2>
        <label className="field"><Label en="Month and year"/>
            <input type="month" min="1000-01" max="9999-12" value={year+'-'+String(month).padStart(2,'0')}
                onChange={e=>{
                    const [y,m]=e.target.value.split('-').map(Number);
                    if(y>=1000 && y<=9999 && m)set({report:view,year:y,month:m},{replace:true});
                }}/>
        </label>
        {!report?<PageState query={query} subject="report" empty={query.isSuccess?'No report available':null}/>:<>
            {(data.warning || report.activity?.some(a=>a.beforeStart && a.posted)) && <p role="alert">Records need reconciliation.</p>}
            {!member && <>
                {rows?.some(row=>row.calendarMonth===month) && <Card title={months[month-1]+' '+year} value={amount(selected[loan?'outstanding':'net'])}>
                    <Metrics data={selected} fields={loan?loanSummary:financialSummary} labels={names}/>
                </Card>}
                <h3><Label en={title+' Report'}/> · {year}</h3>
            </>}
            {events?<LoanEvents report={report} query={query} personal={!!data.member}/>:!rows?.length?
            <PageState query={query} subject="report" empty="No records for this month"/>:
            <FinancialTable title={member?months[month-1]+' '+year:title+' '+year}>
                    <thead>
                        {member && <tr><th colSpan="3"><Label en="Member"/></th><th colSpan="4"><Label en="Loan"/></th><th colSpan="3"><Label en="Payable"/></th><th colSpan="3"><Label en="Received"/></th><th><Label en="Expense"/></th></tr>}
                        <tr><th><Label en="SN"/></th><th><Label en={member?'Member Name':'Month'}/></th>{fields.map(k=><th key={k}><Label en={names[k]} hi={k==='charge'?'देय ब्याज':undefined}/></th>)}</tr>
                    </thead>
                    <tbody>{rows?.map((row,i)=><tr key={i}>
                        <td>{i+1}</td><td>{member?row.name:<Link to={link(loan?'transactions':'members',year,row.calendarMonth)}>{months[row.calendarMonth-1]}</Link>}</td>
                        {cells(row)}
                    </tr>)}</tbody>
                    {rows && <tfoot><tr><th colSpan="2"><Label en={!member&&loan?'Opening / flows / closing':'Total'}/></th>{cells(member?report.memberTotals:report.totals,true)}</tr></tfoot>}
            </FinancialTable>}
            <small className="muted"><Label hi="— मिलान या शर्तों की पुष्टि बाकी है।" en="— Pending reconciliation or confirmed terms."/> {member?<Label hi="केवल अधिकृत रिकॉर्ड दिखाए गए हैं।" en="Only authorized records are shown."/>:!loan&&<Label hi="मासिक शेष में नकद की शुद्ध आवक या निकासी दिखाई जाती है।" en="Monthly remaining amount shows net cash movement."/>}</small>
        </>}
    </div>;
}

function LoanEvents({report,query,personal}){
    const rows=report.loanEvents;
    return <>
        <h3><Label en={personal?'My transactions':'Committee transactions'}/></h3>
        {!rows?.length?<PageState query={query} subject="transactions"
            empty={rows?'No loan transactions this month':'Transactions pending reconciliation'}/>:
        <FinancialTable title="Loan transactions">
            <thead><tr>{['Date (IST)','Member','Transaction','Amount'].map(t=><th scope="col" key={t}><Label en={t}/></th>)}</tr></thead>
            <tbody>{rows.map((row,i)=><tr key={i}><td>{row.date}</td><td>{row.name}</td>
                <td><Label en={titles[row.kind]}/></td><td>{amount(row.amount)}</td></tr>)}</tbody>
        </FinancialTable>}
    </>;
}
