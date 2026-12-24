import {Link} from 'react-router-dom';
import {PageState} from '../components/UI';
import {usePage} from '../services/queryKeys';
import {amount} from './FinancialReport';
import {Label,LanguageScope} from '../components/Language';

const columns=['S.No.','Member Name','Total Installment','Profit Distribution %','Interest Share',
    'Fine Share','Total Amount','Expense Share','Remaining Balance'];
const cells=values=>values.map((v,i)=><td key={i}>{i===1?v+'%':amount(v)}</td>);

export default function Distribution(){
    const query=usePage('/summary',{report:'distribution'});
    const data=query.data?.dashboard?.distribution;
    return <section className="card stack">
        <Link to="/">← Dashboard</Link>
        <h2>Committee Balance Distribution</h2>
        {!query.isSuccess?<PageState query={query} subject="distribution"/>:!data?
            <p role="alert">Allocation records need reconciliation.</p>:<>
            <LanguageScope kind="hi"><p><Label en="Current ratios only. Shares reflect historical allocations."
                hi="प्रतिशत वर्तमान अनुपात हैं। हिस्से दर्ज आवंटनों के अनुसार हैं।"/></p></LanguageScope>
            <div className="table-wrap"><table className="distribution">
                <thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead>
                <tbody>{data.rows.map(({name,values},i)=><tr key={i}><td>{i+1}</td><td>{name}</td>{cells(values)}</tr>)}</tbody>
                <tfoot><tr><th colSpan={2}>Total</th>{cells(data.totals)}</tr></tfoot>
            </table></div>
            <p>Member balances {amount(data.totals[6])} − Outstanding loans {amount(data.principal)} = Available cash {amount(data.cash)}</p>
        </>}
    </section>;
}
