import {Expandable,LanguageScope,Label} from '../components/Language';
import {useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {CorrectionRequest,CorrectionReview} from '../components/CorrectionReview';
import {usePage} from '../services/queryKeys';
import {PaymentDetails} from '../components/FinancialCalculation';
import {amount} from './FinancialReport';
import ProfitHistory from '../components/ProfitHistory';

export default function History(){
    const [params]=useSearchParams();
    const review=params.get('review');
    if(review)return <CorrectionReview selected={review}/>;
    return <ReceiptHistory key={params.has('expenses')?'expenses':'history'}/>;
}

const registerLabels={monthly:'मासिक किस्त',loan:'ऋण',interest:'ब्याज',fine:'जुर्माना',received:'प्राप्त',back:'वापस',total:'कुल'};
function ReceiptHistory(){
    const {user}=useAuth();
    const summary=usePage('/summary',{},user.role==='Member');
    const [params,navigate]=useSearchParams();
    const savedMonth=params.get('period');
    const [period,set]=useState(()=>/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(savedMonth)
        ?savedMonth:new Date(Date.now()+19800000).toISOString().slice(0,7));
    const [year,month]=period.split('-').map(Number);
    const records=usePage('/deposits',{year,month},!!month);
    const selected=params.get('receipt');
    function show(id){
        const next=new URLSearchParams(params);
        next.set('period',period);
        if(id)next.set('receipt',id);
        else next.delete('receipt');
        navigate(next,{replace:!id});
    }
    const [from,start]=useState('');
    const [to,end]=useState('');
    const deposits=records.data?.deposits||[];
    const rows=deposits.filter(d=>{
        if(!from && !to)return true;
        const stamp=d.paidAt||d.createdAt;
        if(!stamp)return false;
        const day=calendar.format(new Date(stamp));
        return (!from||day>=from) && (!to||day<=to);
    });
    const current=rows.find(d=>d._id===selected);
    if(current)return <LanguageScope kind="hi"><div className="stack">
        <button className="primary" onClick={()=>show(null)}><Label en="← History"/></button>
        {current.adjustedReceipt && <div className="card stack receipt-adjustments" style={{overflowWrap:'anywhere'}}>
            <strong><Label en="Corrected total ·"/> {amount(current.adjustedReceipt.total)}</strong>
            <div><Label en="Principal repaid"/> {amount(current.adjustedReceipt.repayment)} · <Label en="Remaining"/> {amount(current.adjustedReceipt.remaining)}</div>
            {current.appliedCorrections.map(a=><small key={a.id} style={{overflowWrap:'anywhere'}}><Label en={a.category?.replaceAll('_',' ').toUpperCase()||'PRINCIPAL REPAYMENT'}/> · {amount(a.delta)} · <Label en="Adjustment"/> {a.id}</small>)}
            <strong role="heading" aria-level={3}><Label en="Original receipt below"/></strong>
        </div>}
        <PaymentDetails bill={current.receipt}/>
        <CorrectionRequest key={current._id} record={current}/>
    </div></LanguageScope>;
    return <div className="stack">
        {user.role==='Member' && <ProfitHistory items={summary.data?.dashboard?.member?.profitHistory}/>}
        <ManualBook/>
        <ExpenseHistory/>
        <Link to="/history?review=all"><Label en="Financial correction requests"/></Link>
        <label className="field"><Label en="Accounting month"/><input type="month" value={period} onChange={e=>{set(e.target.value);start('');end('')}}/></label>
        <Expandable className="card dates">
            <summary><Label en="Payment dates within month · IST"/> {(from||to)&&<Label hi="(फ़िल्टर लागू)" en="(filtered)"/>}</summary>
            <div className="stack">
                <button className="primary" onClick={()=>{const today=calendar.format(new Date());set(today.slice(0,7));start(today);end(today)}}><Label en="Today's Records"/></button>
                <label className="field"><Label en="Date / From"/><input type="date" value={from} onChange={e=>{start(e.target.value);end(e.target.value)}}/></label>
                <label className="field"><Label en="Through"/><input type="date" value={to} onChange={e=>end(e.target.value)}/></label>
                {from && to && from>to && <p role="alert"><Label en="End date must follow start date."/></p>}
                <button onClick={()=>{start('');end('')}}><Label en="Clear dates"/></button>
            </div>
        </Expandable>
        <section className="card recent-receipts">
        <h3><Label en="Recent Receipts" hi="हाल की रसीदें"/></h3>
        {records.data&&records.readOnly&&<small><Label en="Last saved receipts" hi="सहेजी गई रसीदें"/></small>}
        {rows.map(d=>d.receipt?<button className="metric open-receipt" key={d._id} onClick={()=>show(d._id)}>
            <span>{d.receipt.name} · {d.receipt.month}{d.adjustedReceipt&&<Label hi=" · संशोधित" en=" · Corrected"/>}</span><b>{amount((d.adjustedReceipt||d.receipt).total)} →</b>
        </button>:<section key={d._id}>
            <b role="heading" aria-level={3}>{d.member?.name} · <Label en="Historical record"/></b>
            {Object.entries(records.data.register.entries[deposits.indexOf(d)]).map(([k,v])=><div key={k} className="metric"><LanguageScope kind="hi"><Label en={k} hi={registerLabels[k]}/></LanguageScope><b>{amount(v)}</b></div>)}
        </section>)}
        {!records.data&&(records.isError||records.isPaused)?<p role="alert"><Label en="Records unavailable"/> <button onClick={()=>records.refetch()}><Label en="Retry"/></button></p>:
            !rows.length && <p role="status"><Label en={records.isLoading?'Loading…':'No records found'}/></p>}
        </section>
    </div>;
}
import {useAuth} from '../context/AuthContext';


const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'});
function ExpenseHistory(){
    const [params]=useSearchParams();
    const [open,toggle]=useState(params.has('expenses'));
    const [from,start]=useState(''),[to,end]=useState('');
    const invalid=from && to && from>to;
    const query=usePage('/committee/expenses',{from:from||undefined,to:to||undefined},open && !invalid);
    return <Expandable className="card" open={open} onToggle={e=>toggle(e.currentTarget.open)}>
        <summary><Label hi="खर्च का इतिहास" en="Expense History"/></summary>
        {open && <div className="stack">
            <label className="field"><Label en="From"/><input type="date" value={from} onChange={e=>start(e.target.value)}/></label>
            <label className="field"><Label en="To"/><input type="date" value={to} onChange={e=>end(e.target.value)}/></label>
            {invalid?<p role="alert"><Label en="Check date range"/></p>:!query.data&&(query.isError||query.isPaused)?<p role="alert"><Label en="Cannot load expenses"/></p>:
                !query.data?<Label en="Loading…"/>:!query.data.items.length?<Label en="No expenses"/>:query.data.items.map(item=>
                    <article key={item.id} style={{overflowWrap:'anywhere'}}>
                        <b>{item.date} · {item.category} · {amount(item.amount)}</b>
                        <p>{item.purpose}</p>
                        {item.count} <Label hi="सदस्य" en="members"/> · {item.shares?
                            <>{[...new Set(item.shares.map(s=>amount(s.amount)))].join(' / ')} <Label hi="प्रति सदस्य" en="per member"/></>:
                            <><Label hi="आपका हिस्सा" en="Your share"/> {amount(item.share)}</>}
                        {item.originalAmount && <p><Label en="Original"/> {amount(item.originalAmount)}
                            {item.originalShare && <><Label hi=" · आपका मूल हिस्सा" en=" · Your original share"/> {amount(item.originalShare)}</>}</p>}
                        {item.appliedCorrections?.map(a=><p key={a.id}><Label en="Adjustment"/> {a.id} · {amount(a.delta)}</p>)}
                        <CorrectionRequest record={item} expense/>
                    </article>)}
        </div>}
    </Expandable>;
}

function ManualBook(){
    const {user}=useAuth();
    const admin=user?.role==='Admin';
    if(!admin && user?.role!=='Member')return null;
    return <Expandable className="card manual">
        <summary><Label hi="उपयोग पुस्तिका" en="Manual Book"/></summary>
        <div className="stack">
            <h3><Label hi={admin?'प्रशासक निर्देशिका':'सदस्य निर्देशिका'} en={(admin?'Admin':'Member')+' Manual Book'}/></h3>
            {admin?<><Label hi="समिति के नियमों के अनुसार सदस्य जाँचें और हर समिति का हिसाब अलग रखें।" en="Check member eligibility and maintain separate committee ledgers."/>
                <Label hi="जमा पृष्ठ पर रिकॉर्ड जोड़ने के विकल्प से सदस्य चुनें। राशि जाँचकर सेव करें। इतिहास की रसीदें दैनिक संग्रह और मासिक रिपोर्ट से मिलाएँ।" en="In Deposit choose Add record, select the member, check amounts and save. Reconcile History receipts with Daily Collection and monthly financial reports."/>
                <Label hi="केवल प्रशासक इस महीने की रसीद से सुधार माँग सकता है। मंजूरी के बाद प्रशासक सुधार लागू करे। मूल रसीद और बदलाव जाँचें।" en="Only Admin can request a correction from a current accounting month receipt. After approval, explicitly apply it and check the original and adjustment."/>
                <Label hi="सदस्य सूची में सदस्य दबाएँ या देर तक दबाएँ। सदस्य विवरण में राशि भरकर मंजूरी माँगें। मंजूरी पर उसी सदस्य को वही राशि दें।" en="Tap or long-press a member, open Member Details, enter the loan amount and request approval. Distribute the approved amount there to the same member."/>
                <Label hi="जमा पृष्ठ में खर्च खोलें। इस महीने की तारीख, राशि, श्रेणी और उद्देश्य जाँचकर एक बार पोस्ट करें। इतिहास में मिलान करें।" en="In Deposit open Expense. Check available cash, amount, current month date, category and purpose. Post once and verify in Expense History before retrying."/></>:<>
                <Label hi="इतिहास में खर्च की तारीखें चुनकर अपना हिस्सा देखें। गलती पर तारीख और राशि प्रशासक को भेजें।" en="Filter Expense History by date. Compare your share with Member Details and message Admin with the date and amount if incorrect."/>
                <Label hi="अपनी जमा जाँचने के लिए इतिहास में महीना और रसीद खोलें। गलती पर रसीद और तारीख प्रशासक को संदेश में भेजें। केवल प्रशासक इसी महीने का सुधार माँग सकता है।" en="Check your own deposits by month in History. Message Admin the receipt reference and date for errors. Only Admin can request a current-month correction."/>
                <Label hi="मुख्य पृष्ठ पर अपना ऋण देखें। पात्र होने पर सूचना खोलें और स्वयं वोट दें।" en="Review your loan on the dashboard. Open voting notifications and cast your own vote when eligible."/>
            </>}
            <Label hi="खर्च दर्ज करते समय सभी सक्रिय और निष्क्रिय सदस्य बराबर हिस्सा देते हैं। बचा पैसा सदस्य पहचान संख्या के क्रम में बँटता है। बाद में सदस्य बदलने से पुराना बँटवारा नहीं बदलता।" en="All members at posting share expenses equally, including inactive members. Spare paise follow member ID order. Later membership changes leave past allocations intact. Expenses reduce capital and cash once without changing loan principal."/>
            <Label hi="सदस्य निष्क्रिय होने पर आगे का ब्याज और फाइन बाँटने के लिए उसकी जमा किस्तें और सक्रिय सदस्यों की अनुमानित अंतिम किस्तें गिनी जाती हैं। अवधि पूरी होने पर वास्तविक जमा से मिलान होता है।" en="After deactivation, new interest and fine shares use actual deposits for inactive members and projected final installments for active members. Provisional shares are reconciled at maturity against actual deposits."/>
            <Label hi="किस्त, चालू ब्याज, फाइन, ऋण वापसी या खर्च में सुधार इसी महीने करें। सक्रिय सदस्यों में कम से कम आधे की सहमति चाहिए। प्रभावित सदस्य भी वोट दे सकता है।" en="Correct the installment, current interest, fine, principal repayment or expense this IST month. At least half of currently active members must approve, rounded up. The affected member can vote."/>
            <Label hi="सक्रिय सदस्य बदलने पर वोट फिर गिने जाते हैं। मंजूरी के बाद प्रशासक को सुधार लागू करना होगा। खर्च का पुराना सदस्य समूह नहीं बदलता।" en="Active votes are recalculated when membership changes. Only Admin can apply after approval. Expense shares retain the original roster."/>
            <Label hi="ऋण पर उधारकर्ता वोट नहीं देता। आधे पात्र सक्रिय सदस्यों की सहमति चाहिए, भिन्न को ऊपर गोल करें। राशि बदलने पर फिर मंजूरी लें।" en="Borrowers cannot vote on their loan. Half the eligible active members must approve, rounded up. Amount changes require fresh approval."/>
            <Label hi="संदेश के लिए संदेश पृष्ठ और लंबित सूचनाओं के लिए मुख्य पृष्ठ खोलें।" en="Use Messages for committee communication and check dashboard notifications for pending actions."/>
        </div>
    </Expandable>;
}
