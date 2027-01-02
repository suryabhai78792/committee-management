import {useLayoutEffect,useRef} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import {ArrowLeft,CircleHelp,MessageCircle} from 'lucide-react';
import {Label} from '../components/Language';
import {ProgressLine} from './FastShell';
import {whitePanel} from './nativeBridge';
import {settings} from '../pages/More';

const primary={'/deposit':'Deposit','/members':'Members','/history':'History'};
const topics={
    Deposit:['Choose a member and month. Check the amounts before submitting.','सदस्य और महीना चुनें। जमा करने से पहले राशि जाँचें।'],
    Members:['Select a member to see their details.','विवरण देखने के लिए सदस्य चुनें।'],
    History:['Review recorded transactions and open the relevant entry.','लेनदेन की सूची में संबंधित प्रविष्टि खोलें।'],
    Downloads:['Choose the records and file format to download.','रिकॉर्ड और फ़ाइल का प्रकार चुनें।'],
    Activity:['Review recent committee activity.','समिति की हाल की गतिविधियाँ देखें।'],
    Notifications:['Open an update to review its details.','विवरण के लिए सूचना खोलें।'],
    Reports:['Review the selected report. Use Back to return to its parent.','चुनी हुई रिपोर्ट देखें। पिछली स्क्रीन के लिए वापस जाएँ।'],
    Settings:['Select an option to review your preferences. Use Help & Support for assistance.','अपनी सेटिंग चुनें। सहायता के लिए Help & Support खोलें।']
};
// Populate by exact route and role with reviewed {title,description,url} entries only.
const tutorials=new Map();

function Help({title,topic,context,close}){
    const ref=useRef(null);
    useLayoutEffect(()=>{
        const dialog=ref.current;
        dialog.showModal();
        return ()=>dialog.close();
    },[]);
    const [en,hi]=topics[topic];
    const video=tutorials.get(context);
    return <dialog ref={ref} className="page-help" onCancel={event=>{event.preventDefault();close()}} aria-labelledby="help-title">
        <header className="route-bar"><button aria-label="Back" onClick={close}><ArrowLeft/></button></header>
        <section>
        <h2 id="help-title">{title} Help</h2>
        <p><Label en={en} hi={hi}/></p>
        {video&&URL.canParse?.(video.url)&&new URL(video.url).protocol==='https:'?
            <><a href={video.url} target="_blank" rel="noopener noreferrer">{video.title}</a><p>{video.description}</p></>:
            <p><Label en="No tutorial available yet." hi="अभी कोई ट्यूटोरियल उपलब्ध नहीं है।"/></p>}
        </section>
    </dialog>;
}

export default function RouteHeader({role}){
    const {pathname,state,search}=useLocation(),navigate=useNavigate();
    const help=state?.pageHelp===true;
    const page=pathname.replace(/\/$/,'');
    const topic=primary[page]||({'/download':'Downloads','/activity':'Activity','/notifications':'Notifications','':'Reports'}[page]||'Settings');
    const params=new URLSearchParams(search);
    const report=topic==='Reports'?params.get('report'):null;
    const [,,group,option]=page.split('/');
    const menu=topic==='Settings'&&settings(role==='Admin').find(row=>row[0]===group);
    const title=menu?.[4]?.find(row=>row[0]===option)?.[1]||menu?.[1]||
        ({finance:'Monthly Financial Details',loans:'Monthly Loan Details',members:'Member-wise Financial Details',
          transactions:'Loan transactions',expenses:'Committee Expense Details',distribution:'Committee Balance Distribution'}[report])||topic;
    function back(){
        if(help||state?.fromProfile)return navigate(-1);
        if(page.startsWith('/settings/')){
            if(state?.fromSettings&&history.state?.idx>0)return navigate(-1);
            return navigate('/settings',{replace:true});
        }
        if(report==='transactions'||report==='members'){
            params.set('report',report==='transactions'?'loans':'finance');
            return navigate('/?'+params,{replace:true});
        }
        navigate('/',{replace:true});
    }
    useLayoutEffect(()=>whitePanel(state?.fromProfile||help||!primary[page]?back:null),[help,page,search,state]);
    return <>
        <header className={page==='/notifications'?'route-bar notices':'route-bar'}>
            {primary[page]&&!state?.fromProfile?<h1>{topic}</h1>:<button aria-label="Back" onClick={back}><ArrowLeft/></button>}
            {page==='/notifications'&&<><h1><Label hi="सूचनाएँ" en="Notifications"/></h1>
                <button aria-label="Messages" onClick={()=>navigate('/messages')}><MessageCircle/></button></>}
            <button aria-label={title+' help'} onClick={()=>navigate(pathname+search,{state:{...state,pageHelp:true},preventScrollReset:true})}><CircleHelp/></button>
        </header>
        <ProgressLine/>
        {help&&<Help title={title} topic={topic} context={JSON.stringify([role,page,report])} close={back}/>}
    </>;
}
