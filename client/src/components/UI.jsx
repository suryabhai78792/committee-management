import { useState } from 'react';
import { ChevronDown, ChevronRight, X, LoaderCircle } from 'lucide-react';
export const money = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(n||0));
export function Card({title, value, children, defaultOpen=true}) {
 const [open,setOpen]=useState(defaultOpen);
 return <section className="card"><button className="section-head" onClick={()=>setOpen(!open)}><span className="flex items-center gap-2">{open?<ChevronDown size={18}/>:<ChevronRight size={18}/>}<b>{title}</b></span><strong>{value}</strong></button>{open&&<div className="card-content">{children}</div>}</section>;
}
export function Modal({title,close,children}) { return <div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&close()}><div className="modal"><div className="flex justify-between items-center mb-4"><h2>{title}</h2><button onClick={close}><X/></button></div>{children}</div></div>; }
export function Field({label,...props}) { return <label className="field"><span>{label}</span><input {...props}/></label>; }
export function Spinner(){return <LoaderCircle className="animate-spin" size={20}/>;}
