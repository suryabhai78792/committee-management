import {Label,LanguageScope} from './Language';
import { useState,useId,useRef,useEffect } from 'react';
import { ChevronDown, ChevronRight, X, LoaderCircle } from 'lucide-react';
export const money = n => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(n||0));
export function Card({title, value, children, defaultOpen=false,showValueWhenOpen=false,icon:Icon,tone=''}) {
 const [open,setOpen]=useState(defaultOpen);
 if(Icon)return <section className={'card category '+tone}>
   <button type="button" className="section-head" aria-expanded={open} onClick={()=>setOpen(!open)}>
     <span className="heading"><span className="glyph"><Icon size={18}/></span><b><LanguageScope kind="en">{title}</LanguageScope></b></span>
     {(!open || showValueWhenOpen) && <strong>{value}</strong>}{open?<ChevronDown size={18}/>:<ChevronRight size={18}/>}
   </button>
   {open && <div className="card-content"><LanguageScope kind="hi">{children}</LanguageScope></div>}
 </section>;
 return <section className="card"><button type="button" className="section-head" aria-expanded={open} onClick={()=>setOpen(!open)}><span className="flex items-center gap-2">{open?<ChevronDown size={18}/>:<ChevronRight size={18}/>}<b><LanguageScope kind="en">{title}</LanguageScope></b></span><strong>{value}</strong></button>{open&&<div className="card-content"><LanguageScope kind="hi">{children}</LanguageScope></div>}</section>;
}
export function PageState({query,subject,empty}){
 const failed=query.isError||query.isPaused;
 return <div className="card" role={failed?'alert':'status'}>
   {failed?<><Label hi="जानकारी उपलब्ध नहीं" en={subject+' unavailable.'}/> <button className="primary" onClick={()=>query.refetch()}><Label en="Retry"/></button></>:
    empty?<Label en={empty}/>:<><Label hi="जानकारी आ रही है…" en={'Loading '+subject+'…'}/> <Spinner/></>}
 </div>;
}
export function FinancialTable({title,children}){
 return <div className="table-wrap financial-table" role="region" aria-label={title} tabIndex={0}>
   <table aria-label={title}>{children}</table>
 </div>;
}
export function Modal({title,close,children}){
 const dialog=useRef(null),heading=useId();
 useEffect(()=>{
    const previous=document.activeElement;
    dialog.current.focus();
    return ()=>previous?.focus();
 },[]);
 function key(e){
    if(e.key==='Escape')close();
    if(e.key!=='Tab')return;
    const items=dialog.current.querySelectorAll('input:enabled,button:enabled,select:enabled,textarea:enabled,a[href]');
    const first=items[0],last=items[items.length-1];
    if(document.activeElement===dialog.current || document.activeElement===(e.shiftKey?first:last)){
        e.preventDefault();
        (e.shiftKey?last:first)?.focus();
    }
 }
 return <div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&close()}>
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby={heading} tabIndex={-1} ref={dialog} onKeyDown={key}>
        <div className="flex justify-between items-center mb-4"><h2 id={heading}><Label en={title}/></h2>
        <button type="button" aria-label="Close" onClick={close}><X/></button></div>{children}
    </div>
 </div>;
}
export function Field({label,...props}) { return <label className="field"><Label en={label}/><input {...props}/></label>; }
export function Spinner(){return <LoaderCircle className="animate-spin" size={20}/>;}
