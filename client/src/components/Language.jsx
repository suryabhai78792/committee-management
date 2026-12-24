import {Children,createContext,useCallback,useContext,useState} from 'react';
import './finance.css';
import {terms} from '../universal-ui/terms';
const Language=createContext(null);
export const useLanguage=()=>useContext(Language);
const Scope=createContext('both');
export function LanguageScope({kind,children}){
    const parent=useContext(Scope);
    return <Scope.Provider value={parent==='en'?'en':kind}>{children}</Scope.Provider>;
}
export function Expandable({children,...props}){
    return <details {...props}>{Children.map(children,child=>
        <LanguageScope kind={child?.type==='summary'?'en':'hi'}>{child}</LanguageScope>
    )}</details>;
}
function useDisplay(){
    const scope=useContext(Scope);
    return useLanguage().mode==='en'?'en':scope;
}
// Native options and input placeholders cannot contain markup.
export function useText(interior=false){
    const scope=useDisplay();
    const mode=interior && scope==='both'?'hi':scope;
    return (en,hi=Object.hasOwn(terms,en)?terms[en]:undefined)=>mode==='en'||!hi?en:mode==='hi'?hi:hi+' · '+en;
}
export function LanguageProvider({children}){
    const [mode,change]=useState(()=>localStorage.getItem('displayLanguage')==='en'?'en':'both');
    const set=value=>{localStorage.setItem('displayLanguage',value);change(value)};
    return <Language.Provider value={{mode,set}}>{children}</Language.Provider>;
}
// A report card can be a link without turning its financial rows into navigation names.
const englishNames=[
    'h1,h2,h3,h4,h5,h6,[role=heading],.page-title small,.arrears-title',
    'caption,legend,thead th,summary,button,[role=button],label.field,form label',
    'nav,[role=navigation],a:not([data-report-content])'
].join(',');
export function Label({en,hi=Object.hasOwn(terms,en)?terms[en]:undefined}){
    const mode=useDisplay();
    const [name,setName]=useState(false);
    const classify=useCallback(node=>{
        if(node)setName(node.closest(englishNames)?'en':node.closest('form')?'instruction':false);
    },[]);
    const display=name==='en' || /^Loading(?:\s|…|\.)/.test(en) || !hi?'en':
        name==='instruction' && mode==='both'?'hi':mode;
    return <span ref={classify} className="dual" lang={display==='both'?undefined:display}>
        {display==='both'?<><span lang="hi">{hi}</span><small lang="en">{en}</small></>:display==='hi'?hi:en}
    </span>;
}
export function LanguageSetting(){
    const {mode,set}=useContext(Language);
    return <label className="field">Language
        <select aria-label="Language" value={mode} onChange={e=>set(e.target.value)}>
            <option value="both">Hindi + English</option><option value="en">English Only</option>
        </select>
    </label>;
}
