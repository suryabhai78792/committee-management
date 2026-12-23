import {createContext,useContext,useState} from 'react';
import './finance.css';
import {terms} from '../universal-ui/terms';
const Language=createContext(null);
export const useLanguage=()=>useContext(Language);
// Native options and input placeholders cannot contain markup.
export function useText(){
    const {mode}=useLanguage();
    return (en,hi=Object.hasOwn(terms,en)?terms[en]:undefined)=>mode==='both' && hi?hi+' · '+en:en;
}
export function LanguageProvider({children}){
    const [mode,change]=useState(()=>localStorage.getItem('displayLanguage')==='en'?'en':'both');
    const set=value=>{localStorage.setItem('displayLanguage',value);change(value)};
    return <Language.Provider value={{mode,set}}>{children}</Language.Provider>;
}
export function Label({en,hi=Object.hasOwn(terms,en)?terms[en]:undefined}){
    const {mode}=useContext(Language);
    return <span className="dual">{mode==='both' && hi?<><span lang="hi">{hi}</span><small lang="en">{en}</small></>:en}</span>;
}
export function LanguageSetting(){
    const {mode,set}=useContext(Language);
    return <label className="field"><Label hi="भाषा" en="Language"/>
        <select aria-label="Language" value={mode} onChange={e=>set(e.target.value)}>
            <option value="both">हिंदी + English</option><option value="en">English Only</option>
        </select>
    </label>;
}
