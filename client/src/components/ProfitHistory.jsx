import {Expandable} from './Language';
import {amount} from '../pages/FinancialReport';
import {Label} from './Language';

const statusLabels={Final:'अंतिम',Provisional:'अनुमानित',Reconciled:'मिलान पूरा','Maturity preview':'अंतिम मिलान का पूर्वावलोकन'};

export default function ProfitHistory({items=[]}){
    if(!items.length)return null;
    return <Expandable className="profit-history" style={{marginTop:12}}>
        <summary><Label hi="लाभ का विवरण" en="Profit history"/></summary>
        {items.map((item,index)=><section key={item.posted+':'+index} style={{paddingBlock:10,borderTop:'1px solid #ddd'}}>
            <strong>{new Date(item.posted).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})} · <Label hi={statusLabels[item.status]} en={item.status}/></strong>
            {item.corrected && <small> · <Label hi="सुधार" en="Corrected"/></small>}
            <div><Label hi="ब्याज" en="Interest"/> {amount(item.interest)} · <Label hi="फाइन" en="Fine"/> {amount(item.fine)}</div>
            {item.interestDelta!=null && <small><Label hi="समायोजन" en="Adjustment"/> · <Label hi="ब्याज" en="Interest"/> {amount(item.interestDelta)} · <Label hi="फाइन" en="Fine"/> {amount(item.fineDelta)}</small>}
        </section>)}
    </Expandable>;
}
