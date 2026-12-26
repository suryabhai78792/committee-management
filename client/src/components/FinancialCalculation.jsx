import {Label,LanguageScope} from './Language';
import {amount} from '../universal-ui/utils/formatAmount';
const month=(period,language)=>new Date(period+'-01T00:00:00Z').toLocaleDateString(language,{month:'long',year:'numeric',timeZone:'UTC'});

function Row({hi,en,main,sub,kind=''}){
    return <div className={'bill-row '+kind}>
        <Label hi={hi} en={en}/>
        {sub!=null && <span className="sub" aria-hidden={main!=null || undefined}>{amount(sub)}</span>}
        {sub!=null && main!=null && <span className="dash" aria-hidden="true"/>}
        {main!=null && <span className="value">{amount(main)}</span>}
    </div>;
}
// One authoritative subtotal. The middle copy is visual only.
export function NestedCalculation({rows,subtotal,title,embedded=false}){
    if(!rows.length)return null;
    const wide=[...rows,subtotal].some(row=>amount(row.value).length>8);
    const content=<div className={wide?'cream wide':'cream'} data-calculation={subtotal.key}>
        {title && <Row hi={title.hi} en={title.en} kind="arrears-title"/>}
        {rows.map(row=><Row key={row.key} hi={row.hi} en={row.en} kind={row.kind} sub={row.value}/>)}
        <Row kind="subtotal" hi={subtotal.hi} en={subtotal.en} sub={subtotal.value} main={subtotal.value}/>
    </div>;
    return embedded?<div className="embedded-calculation metric-calculation">{content}</div>:content;
}
export function OutstandingInterest({rows,total}){
    return <NestedCalculation title={{hi:'पिछला बकाया ब्याज',en:'Outstanding interest'}}
        rows={rows.map(a=>({key:a.month,hi:month(a.month,'hi-IN'),en:month(a.month,'en-IN'),value:a.amount}))}
        subtotal={{key:'arrears',hi:'कुल बकाया',en:'Total arrears',value:total}}/>;
}
export function FinancialCalculation({bill:b,embedded=false}){
    return <section className={embedded?'calculation embedded-calculation':'card calculation'}>
        {!embedded && <h3><Label hi="देय राशि का विवरण" en="Payable Amount Details"/></h3>}
        <Row hi="मासिक किस्त" en="Current installment" main={b.installment}/>
        {embedded
            ? <Row kind="loan-interest" hi={`लोन का ब्याज (${amount(b.basis)} × ${b.rate}%)`}
                en={`Loan Interest (${amount(b.basis)} × ${b.rate}%)`} main={b.charge}/>
            : <Row hi={'वर्तमान ब्याज · '+b.rate+'%'} en={'Interest on '+amount(b.basis)} main={b.charge}/>}
        <OutstandingInterest rows={b.arrears} total={b.previous}/>
        <Row hi={'विलंब शुल्क · '+b.late+' दिन'} en={(embedded?'Fine · ':'')+b.late+' late days × '+amount(b.daily)} main={b.fine}/>
        <Row kind="minimum" hi="न्यूनतम देय" en="Minimum payable" main={b.minimum}/>
    </section>;
}
export function PaymentDetails({bill:b,children}){
    return <LanguageScope kind={b.id?'hi':'both'}><div className="stack payment">
        <header className="card bill-title"><h2>{b.id?<Label hi="जमा रसीद" en="Deposit Receipt"/>:<Label hi="जमा दर्ज करें" en="Add Deposit Record"/>}</h2>
            {b.id && <small>{b.committeeName} · {b.id}</small>}
        </header>
        <section className="card stack">
            <h3><Label hi="सदस्य विवरण" en="Member Details"/></h3>
            <b>{b.name}</b>
            <Label hi={month(b.month,'hi-IN')} en={month(b.month,'en-IN')}/>
            <div className="detail">{b.paidAt?new Date(b.paidAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'}):b.month+'-'+String(b.day).padStart(2,'0')} IST · <Label hi="देय दिन" en="Due"/> {b.dueDay}</div>
        </section>
        <FinancialCalculation bill={b}/>
        {children || <section className="card calculation">
            <Row hi="मूलधन वापसी" en="Principal repaid" main={b.repayment}/>
            <Row hi="शेष ऋण" en="Remaining loan" main={b.remaining}/>
            <Row hi="कुल प्राप्त" en="Total received" main={b.total} kind="minimum"/>
        </section>}
    </div></LanguageScope>;
}
