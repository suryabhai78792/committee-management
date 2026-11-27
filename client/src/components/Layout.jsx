import { useEffect, useState } from 'react';
import { Bell, UserCircle, Home, Wallet, Users, History, X, LogOut, Download, Settings, Clock, MessageCircle } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
export default function Layout() {
 const {user,logout}=useAuth(), nav=useNavigate(); const [now,setNow]=useState(new Date()),[drawer,setDrawer]=useState(false),[committee,setCommittee]=useState('Committee Name');
 useEffect(()=>{const t=setInterval(()=>setNow(new Date()),1000); api.get('/committee').then(r=>setCommittee(r.data.committee.name)).catch(()=>{}); return ()=>clearInterval(t)},[]);
 const admin=user?.role==='Admin';
 const links=admin?[['Home','/',Home],['Deposit','/deposit',Wallet],['Member','/members',Users]]:[['Home','/',Home],['History','/history',History]];
 async function signout(){await logout();nav('/login')}
 return <div className="app-shell"><header className="topbar"><div className="topline"><button onClick={()=>setDrawer(true)} aria-label="Profile"><UserCircle/></button><span>{now.toLocaleDateString('en-IN')} · {now.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</span><button onClick={()=>nav('/messages')} aria-label="Notifications"><Bell/></button></div><h1>{committee}</h1></header><main className="page"><Outlet/></main><nav className="bottom-nav">{links.map(([label,path,Icon])=><NavLink key={path} to={path} end={path==='/'} className={({isActive})=>isActive?'active':''}><Icon size={21}/><span>{label}</span></NavLink>)}</nav>{drawer&&<div className="overlay drawer-overlay" onClick={()=>setDrawer(false)}><aside className="drawer" onClick={e=>e.stopPropagation()}><div className="drawer-top"><UserCircle size={48}/><button onClick={()=>setDrawer(false)}><X/></button><b>{user?.name}</b><small>{user?.email||user?.username}</small></div>{[['History',History,'/history'],['Download',Download,'/download'],['Settings',Settings,'/settings'],['Messages',MessageCircle,'/messages']].map(([label,Icon,path])=><button className="drawer-link" key={label} onClick={()=>{setDrawer(false);nav(path)}}><Icon size={19}/>{label}</button>)}<button className="logout" onClick={signout}><LogOut size={18}/>Logout</button></aside></div>}</div>;
}
