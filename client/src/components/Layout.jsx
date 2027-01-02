import {useSocket} from '../context/SocketContext';
import {CommitteeCards,isHomeReport} from '../pages/Home';
import {whitePanel,listenAlerts,alertNew,enableAlerts} from '../universal-ui/nativeBridge';
import {Label,LanguageScope,useLanguage} from './Language';
import '../universal-ui/surface.css';
import PaymentStatus from './PaymentStatus';
import RouteHeader from '../universal-ui/RouteHeader';
import {ProgressLine} from '../universal-ui/FastShell';
import {PublicPanel} from './DashboardPanel';
import {useConnected} from '../services/connectivity';
import {Avatar} from './MessageInfo';
import {useLayoutEffect,useRef} from 'react';
import {useCommittee} from '../context/CommitteeContext';
import { useEffect, useState } from 'react';
import { Bell, UserCircle, Home, Wallet, Users, History, X, LogOut, Download, Settings, Clock, MessageCircle, CalendarDays } from 'lucide-react';
import { useLocation, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import { unreadLabel } from '../utils/messageReceipts.js';
import {usePage,useFinancialTime} from '../services/queryKeys';

function useNotificationCount(){
 const items=usePage('/bulletins',{history:'1'}).data?.items;
 const previous=useRef(null);
 useEffect(()=>{previous.current=alertNew(previous.current,items)},[items]);
 return items?.filter(n=>!n.readAt).length||0;
}
function MessageBell({open,unread}){
 const label = unreadLabel(unread);
 return <button onClick={open} style={{ position: 'relative' }}
   aria-label={label ? 'Notifications, ' + label + ' unread' : 'Notifications'}><Bell/>{label && <span aria-live="polite" style={{position:'absolute',right:-4,top:-4,
   background:'#b91c1c',color:'white',fontSize:11,borderRadius:10,padding:'2px 5px'}}>{label}</span>}</button>;
}


function MobileClock({mode,now}){
 const ref=useRef(null);
 // Hosted review builds receive the injected Capacitor bridge without the local plugin adapter.
 const bridge=window.Capacitor;
 const android=bridge?.isNativePlatform?.()===true&&bridge.getPlatform?.()==='android';
 const date=now.toLocaleDateString(mode==='en'?'en-IN':'hi-IN-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 useLayoutEffect(()=>{
   const box=ref.current;
   function fit(){
     if(!box.clientWidth)return;
     for(const line of box.querySelectorAll('.date-label,b')){
       line.style.fontSize='';
       const size=parseFloat(getComputedStyle(line).fontSize);
       if(android){
         const css=getComputedStyle(line);
         const range=document.createRange();
         range.selectNodeContents(line);
         // Use rendered advances including fallback glyphs and WebView text scaling.
         const available=line.getBoundingClientRect().width-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight)
             -parseFloat(css.borderRightWidth)-1;
         let requested=size;
         for(let i=0;i<8&&available>0;i++){
           const width=range.getBoundingClientRect().width;
           if(width<=available)break;
           requested=requested*available/width-.1;
           line.style.fontSize=requested+'px';
         }
       }else if(line.scrollWidth>line.clientWidth)line.style.fontSize=(size*line.clientWidth/line.scrollWidth)+'px';
     }
   }
   const observer=new ResizeObserver(fit);
   observer.observe(box);
   if(android){
     // Font scaling can change a line's height without changing the grid width.
     for(const line of box.children)observer.observe(line);
     document.fonts?.addEventListener('loadingdone',fit);
     window.visualViewport?.addEventListener('resize',fit);
   }
   fit();
   return ()=>{
     observer.disconnect();
     document.fonts?.removeEventListener('loadingdone',fit);
     window.visualViewport?.removeEventListener('resize',fit);
   };
 },[android,date,now.getHours()]);
 return <span className="mobile-time" data-platform={android?'android':'web'} ref={ref}><span className="date-label">{date}</span><b>{now.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).toUpperCase()}</b></span>;
}

export default function Layout() {
 const {ready}=useSocket();
 const unread=useNotificationCount();
 const selection=useCommittee();
 const {user,logout}=useAuth();
 return <Frame {...{ready,unread,selection,user,logout}}/>;
}

function OfflineTime(){
 const stamp=useFinancialTime();
 const date=stamp&&new Date(stamp);
 const value=date&&date.toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'});
 return <p role="status" className="cache-note">{value?<time dateTime={stamp}><Label hi={'डेटा समय · '+value+' IST'} en={'Data as of: '+value+' IST'}/></time>:<Label hi="केवल पढ़ें · समय उपलब्ध नहीं" en="Read only · Sync time unavailable"/>}</p>;
}

export function Startup({busy=true,role}){
 return <Frame restricted busy={busy} user={{name:'',role}} unread={0}/>;
}

function Frame({ready,user,selection,logout,unread,restricted=false,busy=false}){
 const online=useConnected();
 const {mode}=useLanguage();
 const {pathname,search,state,key}=useLocation();
 const home=restricted||pathname==='/'&&!isHomeReport(new URLSearchParams(search).get('report'));
 const nav=useNavigate(),panelRef=useRef(null);
 const [now,setNow]=useState(new Date());
 const drawer=!!(home&&!restricted&&state?.profile&&state.committee===selection?.id);
 const closeDrawer=()=>nav(-1);
 const panelMounted=drawer||(!restricted&&state?.fromProfile);
 useLayoutEffect(()=>{
   if(!home)return;
   setNow(new Date());
   const t=setInterval(()=>setNow(new Date()),1000);
   return ()=>clearInterval(t);
 },[home]);
 useLayoutEffect(()=>{
   const header=document.querySelector('.topbar,.route-bar');
   if(!header)return;
   const root=document.getElementById('root');
   const observer=new ResizeObserver(()=>{
     if(!header.isConnected||!root.querySelector('.connection'))return;
     root.style.setProperty('--connection-height',header.getBoundingClientRect().height+'px');
   });
   observer.observe(header,{box:'border-box'});
   const monitor=new MutationObserver(()=>{
     if(root.querySelector('.connection'))root.style.setProperty('--connection-height',header.getBoundingClientRect().height+'px');
     else root.style.removeProperty('--connection-height');
   });
   monitor.observe(root,{childList:true});
   return ()=>{
     monitor.disconnect();
     observer.disconnect();
     root.style.removeProperty('--connection-height');
   };
 },[home,pathname,search]);
 const admin=user?.role==='Admin';
 const links=!user.role?[]:[['Home','/',Home,'होम'],...(admin?[['Deposit','/deposit',Wallet,'जमा'],['Member','/members',Users,'सदस्य']]:[]),['History','/history',History,'इतिहास']];
 const actions=[['History',History,'/history','इतिहास'],['Download',Download,'/download','डाउनलोड'],
  ['Settings',Settings,'/settings','सेटिंग'],...(admin?[['Activity',Clock,'/activity','गतिविधि']]:[]),
  ['Messages',MessageCircle,'/messages','संदेश']];
 useEffect(()=>{
   if(!drawer)return;
   const panel=document.querySelector('.drawer');
   const previous=document.activeElement;
   if(selection.profile.current?.key===key)panel.scrollTop=selection.profile.current.scroll;
   panel.querySelector('button').focus({preventScroll:true});
   function key(e){
     if(e.key==='Escape')closeDrawer();
     if(e.key!=='Tab')return;
     const items=[...panel.querySelectorAll('button,select,input,summary')].filter(el=>el.getClientRects().length);
     const first=items[0],last=items[items.length-1];
     if(e.shiftKey?document.activeElement===first:document.activeElement===last){
       e.preventDefault();
       (e.shiftKey?last:first).focus();
     }
   }
   document.addEventListener('keydown',key);
   return ()=>{document.removeEventListener('keydown',key);previous?.focus({preventScroll:true})};
 },[drawer]);
 useLayoutEffect(()=>{if(drawer)return whitePanel(()=>closeDrawer())},[drawer]);

 useEffect(()=>{if(!restricted)return listenAlerts(()=>nav('/notifications'))},[nav,restricted]);
 async function signout(){await logout();nav('/login')}
 const Content=restricted?'div':'main';
 return <div className="app-shell" inert={restricted?'':undefined} aria-hidden={restricted||undefined}>
   {home&&<header className="topbar" aria-hidden={drawer} style={drawer?{visibility:'hidden'}:undefined}>
     <span className="dashboard-white" aria-hidden="true"/>
     <div className="topline">
       <strong className="desktop-title">Committee Management</strong>
       <span className="desktop-status">{ready?'Online':'Offline'} <CalendarDays size={16}/></span>
       <button onClick={()=>nav('/',{state:{profile:true,committee:selection.id}})} aria-label="Profile" aria-expanded={drawer}><UserCircle/><Avatar name={user.name}/></button>
       <MobileClock mode={mode} now={now}/>
       <span className="local-clock"><span>{now.toLocaleDateString(mode==='en'?'en-IN':'hi-IN-u-nu-latn',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</span> | <b>{now.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).toUpperCase()}</b></span>
       <MessageBell unread={unread} open={()=>{void enableAlerts();nav('/notifications')}}/>
     </div>

   </header>}
   {!home&&<RouteHeader key={pathname+search} role={user.role}/>}
   <Content className="page">
     {restricted?<><PublicPanel/><ProgressLine busy={busy}/><div className="stack"><CommitteeCards/></div></>:<>
     {!online&&<OfflineTime/>}
     <PaymentStatus/><LanguageScope kind={["/settings","/download","/activity"].includes(pathname)?"en":"both"}><Outlet/></LanguageScope>
     </>}
   </Content>
   <nav className="bottom-nav" aria-label="Main">
     {!user.role&&<><Home/><History/></>}{links.map(([label,path,Icon,hi])=>restricted?
       <span key={path} className="locked-link"><Icon size={21}/><Label hi={hi} en={label}/></span>:
       <NavLink key={path} to={path} end={path==='/'} className={({isActive})=>isActive?'active':''}>
       <Icon size={21}/><Label hi={hi} en={label}/>
     </NavLink>)}
   </nav>
   {panelMounted&&<LanguageScope kind="en"><div style={drawer?undefined:{display:"none"}} className="overlay drawer-overlay" onClick={closeDrawer}>
     <aside ref={panelRef} className="drawer universal-profile" role="dialog" aria-modal="true" aria-label="Profile" onClick={e=>e.stopPropagation()}>
       <div className="drawer-top identity"><Avatar name={user.name}/><button aria-label="Close" onClick={()=>closeDrawer()}><X/></button>
         <b>{user.name}</b>{user.email && <small>{user.email}</small>}
         {user.globalId&&<small>Global User ID · {user.globalId}</small>}

         <div className="profile-committee">{selection.list?.find(c=>c._id===selection.id)?.name}</div>
         <small>{user.role}</small>
       </div>
       {actions.map(([label,Icon,path,hi])=><button className="drawer-link" key={label} onClick={()=>{
         selection.profile.current={key,scroll:panelRef.current.scrollTop};
         nav(path,{state:{fromProfile:true}});
       }}>
         <Icon size={19}/><Label hi={hi} en={label}/>
       </button>)}


       <button className="logout" onClick={signout}><LogOut size={18}/><Label hi="लॉग आउट" en="Logout"/></button>
     </aside>
   </div></LanguageScope>}
 </div>;
}
