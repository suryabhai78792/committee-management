import { createContext, useContext, useState } from 'react';
import api from '../services/api';
const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem('committee_user')); } catch { return null; } });
  async function login(credentials) { const { data } = await api.post('/auth/login', credentials); localStorage.setItem('committee_token', data.token); localStorage.setItem('committee_user', JSON.stringify(data.user)); setUser(data.user); return data.user; }
  async function logout() { try { await api.post('/auth/logout'); } catch {} localStorage.removeItem('committee_token'); localStorage.removeItem('committee_user'); setUser(null); }
  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
