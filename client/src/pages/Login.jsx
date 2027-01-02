import {Label,useText} from '../components/Language';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { WalletCards, LockKeyhole } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PasswordField from '../components/PasswordField';
import { loginError } from '../utils/loginFeedback.js';
import {Forgot} from '../universal-auth/Security';
import api from '../services/api';

export default function Login() {
  const text=useText();
  const [role, setRole] = useState('Admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const nav = useNavigate();

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      await login({ username, password, role });
      nav('/');
    } catch (err) {
      setError(loginError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
      <form className="login-card" onSubmit={submit}>
        <div className="brand-icon"><WalletCards size={30} /></div>
        <h1><Label en="Committee Management"/></h1>
        <div className="role-switch">
          {['Admin', 'Member'].map(name => (
            <button key={name} type="button" disabled={busy} aria-pressed={role === name}
              className={role === name ? 'selected' : ''}
              onClick={() => { setRole(name); setError(''); }}><Label en={name}/></button>
          ))}
        </div>
        <label className="field"><span><Label en="Username / Email"/></span>
          <input required value={username} onChange={e => setUsername(e.target.value)}
            autoComplete="username" placeholder={text('Enter username or email','यूज़रनेम या ईमेल लिखें')} />
        </label>
        <PasswordField key={role} label="Password" required current value={password}
          onChange={e => setPassword(e.target.value)} placeholder={text('Enter password','पासवर्ड लिखें')} />
        {error && <p className="error" role="alert"><Label en={error}/></p>}
        <button className="primary full" disabled={busy}>
          {busy ? <Label en="Signing in…"/> : <><LockKeyhole size={17} /> <Label en="Sign In"/></>}
        </button>
        <a href="/signup">User Sign Up</a>
        <small><button type="button" disabled title="Email recovery is not available in Review">Forgot Password</button> — Email recovery unavailable in Review.</small>
      </form>
    </div>
  );
}

export function Recovery({identity=false}){
  return <main className="login-wrap"><section className="login-card stack">
    <h1>{identity?'Forgot User ID':'Forgot Password'}</h1>
    <Forgot post={(url,data)=>api.post(identity?'/auth/forgot-id':url,data).then(r=>r.data)}/>
    <a href="/login">Return to sign in</a>
  </section></main>
}
