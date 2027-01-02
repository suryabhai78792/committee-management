import {useEffect,useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import api from '../services/api';

const normalize=s=>s.toLowerCase().replace(/(@spriti\.com)+$/,'');
export default function Signup(){
    const input=useRef(null);
    const [id,setId]=useState(''),[result,check]=useState(null),[busy,setBusy]=useState(false),[message,show]=useState('');
    useEffect(()=>{
        const el=input.current;
        function insert(e){
            const text=e.clipboardData?.getData('text/plain')??e.data;
            if(!e.cancelable||e.isComposing||!text||normalize(text)===text)return;
            e.preventDefault();
            el.setRangeText(normalize(text),el.selectionStart,el.selectionEnd,'end');
            el.dispatchEvent(new Event('input',{bubbles:true}));
        }
        el.addEventListener('beforeinput',insert);
        el.addEventListener('paste',insert);
        return ()=>{el.removeEventListener('beforeinput',insert);el.removeEventListener('paste',insert)};
    },[]);
    useEffect(()=>{
        if(!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(id))return;
        const controller=new AbortController();
        const timer=setTimeout(async()=>{
            try{
                const {data}=await api.post('/auth/availability',{globalId:id},{signal:controller.signal});
                if(!controller.signal.aborted)check({id,available:data.available===true});
            }catch{if(!controller.signal.aborted)check({id,error:true})}
        },350);
        return ()=>{clearTimeout(timer);controller.abort()};
    },[id]);
    const current=result?.id===id?result:null;
    async function submit(e){
        e.preventDefault();
        if(busy||!current?.available)return;
        const form=e.currentTarget,values=Object.fromEntries(new FormData(form));
        if(values.password!==values.confirm)return show('Passwords do not match.');
        setBusy(true);
        try{
            const {data}=await api.post('/auth/signup',{...values,globalId:id+'@spriti.com'});
            form.reset();setId('');check(null);show(data.message);
        }catch(err){show(err.response?.data?.message||'Unable to register. Check your details and connection.')}
        finally{setBusy(false)}
    }
    return <main className="login-wrap" style={{gridTemplateColumns:'minmax(0,1fr)',alignItems:'start'}}>
        <form className="login-card stack" onSubmit={submit}>
            <h1>User Sign Up</h1>
            <label className="field">Full Name<input name="name" required maxLength={160} autoComplete="name"/></label>
            <label className="field">Mobile Number<input name="mobile" type="tel" required pattern="\+[1-9][0-9]{9,14}" placeholder="+ country code and number" autoComplete="tel"/></label>
            <label className="field">Global User ID<span style={{display:'flex',alignItems:'center'}}>
                <input ref={input} required style={{minWidth:0,textTransform:'lowercase'}} autoCapitalize="none" autoCorrect="off"
                    autoComplete="off" spellCheck={false} pattern="[a-z0-9][a-z0-9._\-]{0,63}" onInput={e=>{
                        const el=e.currentTarget,pos=el.selectionStart;
                        if(e.nativeEvent.isComposing)return;
                        if(el.value!==normalize(el.value)){el.value=normalize(el.value);el.setSelectionRange(pos,pos)}
                        if(id!==el.value){check(null);setId(el.value)}
                    }} onCompositionEnd={e=>e.currentTarget.dispatchEvent(new Event('input',{bubbles:true}))}/>
                @spriti.com</span></label>
            {current&&<small role="status">{current.error?'Availability check failed':current.available?'User ID available':'User ID not available'}</small>}
            <label className="field">Email Address<input name="email" required type="email" autoComplete="email"/></label>
            <label className="field">Address<input name="address" required maxLength={160} autoComplete="street-address"/></label>
            <label className="field">Password<input name="password" required type="password" minLength={10} autoComplete="new-password"/></label>
            <label className="field">Confirm Password<input name="confirm" required type="password" minLength={10} autoComplete="new-password"/></label>
            <button className="primary" disabled={busy||!current?.available}>Create Account</button>
            {message&&<p role="status">{message}</p>}
            <Link to="/login">Existing User Login</Link>
        </form>
    </main>;
}
