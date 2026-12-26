import {useSocket} from '../context/SocketContext';
import {Label,LanguageScope,useLanguage} from './Language';
import '../universal-ui/surface.css';
import PaymentStatus from './PaymentStatus';
import {Avatar} from './MessageInfo';
import NameRequest from './NameRequest';
import {useLayoutEffect,useRef} from 'react';
import {useCommittee} from '../context/CommitteeContext';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Bell, UserCircle, Home, Wallet, Users, History, X, LogOut, Download, Settings, Clock, MessageCircle, CalendarDays } from 'lucide-react';
import { useLocation, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import { unreadLabel } from '../utils/messageReceipts.js';
import { useMessages } from '../context/MessageContext';

function MessageBell({ receipts, open }) {
 const unread = useSyncExternalStore(receipts?.subscribe ?? noSubscription, receipts?.unread ?? noCount);
 const label = unreadLabel(unread);
 return <button onClick={open} style={{ position: 'relative' }}
   aria-label={label ? 'Messages, ' + label + ' unread' : 'Messages'}><Bell/>{label && <span aria-live="polite" style={{position:'absolute',right:-4,top:-4,
   background:'#b91c1c',color:'white',fontSize:11,borderRadius:10,padding:'2px 5px'}}>{label}</span>}</button>;
}

const noSubscription = () => () => {};
const noCount = () => null;

function MobileClock({mode,now}){
 const ref=useRef(null);
 const date=now.toLocaleDateString(mode==='en'?'en-IN':'hi-IN-u-nu-latn',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 useLayoutEffect(()=>{
   const box=ref.current;
   function fit(){
     if(!box.clientWidth)return;
     const line=box.firstElementChild;
     line.style.fontSize='16px';
     const size=16*box.clientWidth/line.getBoundingClientRect().width;
     line.style.fontSize=Math.floor(size*10)/10+'px';
   }
   const observer=new ResizeObserver(fit);
   observer.observe(box);
   fit();
   return ()=>observer.disconnect();
 },[date,now.getHours()]);
 return <span className="mobile-time" ref={ref}><span>{date} | <b>{now.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).toUpperCase()}</b></span></span>;
}

export default function Layout() {
 const {ready}=useSocket();
 const {mode}=useLanguage();
 const {pathname}=useLocation();
 const selection = useCommittee();
 const feed = useMessages();
 const {user,logout}=useAuth(), nav=useNavigate(); const [now,setNow]=useState(new Date()),[drawer,setDrawer]=useState(false);
 useEffect(()=>{const t=setInterval(()=>setNow(new Date()),1000); return ()=>clearInterval(t)},[]);
 const admin=user?.role==='Admin';
 const links=[['Home','/',Home,'होम'],...(admin?[['Deposit','/deposit',Wallet,'जमा'],['Member','/members',Users,'सदस्य']]:[]),['History','/history',History,'इतिहास']];
 const actions=[['History',History,'/history','इतिहास'],['Download',Download,'/download','डाउनलोड'],
  ['Settings',Settings,'/settings','सेटिंग'],...(admin?[['Activity',Clock,'/activity','गतिविधि']]:[]),
  ['Messages',MessageCircle,'/messages','संदेश']];
 useEffect(()=>{
   if(!drawer)return;
   const panel=document.querySelector('.drawer');
   const previous=document.activeElement;
   panel.querySelector('button').focus();
   function key(e){
     if(e.key==='Escape')setDrawer(false);
     if(e.key!=='Tab')return;
     const items=panel.querySelectorAll('button,select');
     const first=items[0],last=items[items.length-1];
     if(e.shiftKey?document.activeElement===first:document.activeElement===last){
       e.preventDefault();
       (e.shiftKey?last:first).focus();
     }
   }
   document.addEventListener('keydown',key);
   return ()=>{document.removeEventListener('keydown',key);previous?.focus()};
 },[drawer]);
 async function signout(){await logout();nav('/login')}
 return <div className="app-shell">
   <header className="topbar">
     <div className="topline">
       <strong className="desktop-title">Committee Management</strong>
       <span className="desktop-status">{ready?'Online':'Offline'} <CalendarDays size={16}/></span>
       <button onClick={()=>setDrawer(true)} aria-label="Profile" aria-expanded={drawer}><UserCircle/><Avatar name={user.name}/></button>
       <MobileClock mode={mode} now={now}/>
       <span className="local-clock"><span>{now.toLocaleDateString(mode==='en'?'en-IN':'hi-IN-u-nu-latn',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}</span> | <b>{now.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true}).toUpperCase()}</b></span>
       <MessageBell receipts={feed?.receipts} open={()=>nav('/messages')}/>
     </div>

   </header>
   <main className="page">
     {!ready && <p role="status"><Label hi="कनेक्शन की प्रतीक्षा है। जानकारी पुरानी हो सकती है।" en="Offline or reconnecting · data may be stale"/></p>}
     <PaymentStatus/><LanguageScope kind={["/settings","/download","/activity"].includes(pathname)?"en":"both"}><Outlet/></LanguageScope>
   </main>
   <nav className="bottom-nav" aria-label="Main">
     {links.map(([label,path,Icon,hi])=><NavLink key={path} to={path} end={path==='/'} className={({isActive})=>isActive?'active':''}>
       <Icon size={21}/><Label hi={hi} en={label}/>
     </NavLink>)}
   </nav>
   {drawer&&<LanguageScope kind="en"><div className="overlay drawer-overlay" onClick={()=>setDrawer(false)}>
     <aside className="drawer universal-profile" role="dialog" aria-modal="true" aria-label="Profile" onClick={e=>e.stopPropagation()}>
       <div className="drawer-top identity">{user.photo?<img src={user.photo} alt="Profile" className="avatar"/>:<Avatar name={user.name}/>}<button aria-label="Close" onClick={()=>setDrawer(false)}><X/></button>
         <b>{user.name}</b>{user.email && <small>{user.email}</small>}

         <div className="profile-committee">{selection.list?.length>1?selection.picker:<span>{selection.list?.find(c=>c._id===selection.id)?.name}</span>}</div>
         <small>{user.role}</small>
       </div>
       <NameRequest admin={admin}/>
       {actions.map(([label,Icon,path,hi])=><button className="drawer-link" key={label} onClick={()=>{setDrawer(false);nav(path)}}>
         <Icon size={19}/><Label hi={hi} en={label}/>
       </button>)}

       <button className="logout" onClick={signout}><LogOut size={18}/><Label hi="लॉग आउट" en="Logout"/></button>
     </aside>
   </div></LanguageScope>}
 </div>;
}
