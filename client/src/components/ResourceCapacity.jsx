import {Label} from './Language';
export default function ResourceCapacity({quota,refresh}){
    return <div className="resource-capacity" role="status">
        {quota ? <>
            <strong><Label hi={'कमेटियाँ · '+quota.used+' / '+quota.maximum} en={'Real committees · '+quota.used+' of '+quota.maximum}/></strong>
            <p><Label hi={'शेष क्षमता · '+quota.remaining} en={'Remaining capacity · '+quota.remaining}/></p>
            {!quota.remaining && <p className="error"><Label hi="कमेटी की सीमा पूरी हो गई है। नई कमेटी नहीं बना सकते।" en="Committee limit reached. You cannot create another committee."/></p>}
        </> : <><Label hi="क्षमता उपलब्ध नहीं है।" en="Capacity unavailable."/> <button type="button" onClick={refresh}><Label en="Check again"/></button></>}
    </div>;
}
