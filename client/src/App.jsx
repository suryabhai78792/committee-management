import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Home from './pages/Home';
import Deposit from './pages/Deposit';
import Members from './pages/Members';
import History from './pages/History';
import Messages from './pages/Messages';
import { DownloadPage, SettingsPage, ActivityPage } from './pages/More';
function Guard({ children, roles }) { const { user } = useAuth(); if (!user) return <Navigate to="/login" replace />; if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />; return children }
function Shell() { const { user } = useAuth(); return <Routes><Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} /><Route element={<Guard><Layout /></Guard>}><Route index element={<Home />} /><Route path="/deposit" element={<Guard roles={['Admin']}><Deposit /></Guard>} /><Route path="/members" element={<Guard roles={['Admin']}><Members /></Guard>} /><Route path="/history" element={<History />} /><Route path="/messages" element={<Messages />} /><Route path="/download" element={<DownloadPage />} /><Route path="/settings" element={<Guard roles={['Admin']}><SettingsPage /></Guard>} /><Route path="/activity" element={<Guard roles={['Admin']}><ActivityPage /></Guard>} /></Route><Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} /></Routes> }
export default function App() {
    return <AuthProvider>
        <BrowserRouter
            future={{
                v7_startTransition: true,
                v7_relativeSplatPath: true,
            }}
        >
            <Shell />
        </BrowserRouter>
    </AuthProvider>
}
