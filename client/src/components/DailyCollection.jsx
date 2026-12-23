import {useEffect,useState} from 'react';
import {Coins} from 'lucide-react';
import {Card} from './UI';
import {NestedCalculation} from './FinancialCalculation';
import {Label} from './Language';
import {amount} from '../pages/FinancialReport';
import './dailyCollection.css';

const calendar=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'});
function currentDate(){return calendar.format(new Date())}

export default function DailyCollection({data,refresh}){
    const [date,setDate]=useState(currentDate);
    useEffect(()=>{
        let timer;
        function schedule(){
            clearTimeout(timer);
            const next=currentDate();
            if(next!==date){
                setDate(next);
                if(!document.hidden && navigator.onLine)void refresh();
            }
            if(!document.hidden)
                timer=setTimeout(schedule,Date.parse(next+'T00:00:00+05:30')+86400000-Date.now()+50);
        }
        schedule();
        document.addEventListener('visibilitychange',schedule);
        return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',schedule)};
    },[date,refresh]);
    const valid=data?.date===date && data.today!=null;
    const missing=<Label hi="अनुपलब्ध" en="Unavailable"/>;
    return <Card icon={Coins} tone="green daily" defaultOpen={false}
        title={<Label hi="दैनिक संग्रह" en="Daily Collection"/>} value={valid?amount(data.today):missing}>
        {!valid?missing:<>
            <div className="metric"><Label hi="इस महीने आज से पहले" en="Earlier dates this month"/><b>{amount(data.before)}</b></div>
            <NestedCalculation embedded rows={[
                {key:'earlier',hi:'आज की पिछली जमा',en:'Earlier today',value:data.earlier},
                {key:'latest',hi:'आज की अंतिम जमा',en:'Latest Deposit Today',kind:'latest',value:data.latest}
            ]} subtotal={{key:'today',hi:'आज का कुल संग्रह',en:"Today's Total Collection",value:data.today}}/>
            <div className="metric"><Label hi="इस महीने वितरित ऋण" en="Loans issued this month"/><b>{amount(data.issued)}</b></div>
            {data.expense && <div className="metric"><Label hi="इस महीने खर्च" en="Expenses this month"/><b>{amount(data.expense)}</b></div>}
            <div className="metric"><Label hi="इस महीने उपलब्ध राशि" en="Available this month"/><b>{amount(data.available)}</b></div>
        </>}
    </Card>;
}
