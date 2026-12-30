import {Label,LanguageScope} from './components/Language';
import Notifications from './pages/Notifications';
import {useLocation} from 'react-router-dom';
import {PageCache} from './services/queryKeys';
import {LanguageProvider} from './components/Language';
import {CommitteeProvider} from './context/CommitteeContext';
import { MessageProvider } from './context/MessageContext';
import './messaging.css';

import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from 'react-router-dom';

import {
    AuthProvider,
    useAuth
} from './context/AuthContext';

import {
    SocketProvider
} from './context/SocketContext';

import Layout from './components/Layout';
import {Connection} from './universal-ui/FastShell';

import Login,{Recovery} from './pages/Login';

import Home from './pages/Home';

import Deposit from './pages/Deposit';

import Members from './pages/Members';

import History from './pages/History';

import Messages from './pages/Messages';

import {
    DownloadPage,
    SettingsPage,
    ActivityPage
} from './pages/More';


function Guard({ children, roles }) {

    const { user } = useAuth();

    if (!user) {

        return (
            <Navigate
                to="/login"
                replace
            />
        );

    }

    if (
        roles &&
        !roles.includes(user.role)
    ) {

        return (
            <Navigate
                to="/"
                replace
            />
        );

    }

    return children;

}


function Shell() {
    const {pathname}=useLocation();

    const {
        user,
        loading,
        authError,
        restoreSession
    } = useAuth();


    if (loading) {

        return (

            <div
                className="min-h-screen flex items-center justify-center"
                role="status"
            >

                Loading application...

            </div>

        );

    }


    if (authError) {

        return (

            <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6">

                <p role="alert">

                    {authError}

                </p>

                <button
                    type="button"
                    onClick={restoreSession}
                    className="rounded-lg bg-blue-600 px-5 py-2 text-white"
                >

                    <Label en="Retry Connection"/>

                </button>

            </div>

        );

    }


    return (

        <LanguageScope kind={['/login','/messages'].includes(pathname)?'en':'both'}><Routes>

            <Route
                path="/login"
                element={
                    user
                        ? <Navigate to="/" replace />
                        : <Login />
                }
            />


            <Route path="/forgot-password" element={user?<Navigate to="/" replace/>:<Recovery/>}/>
            <Route path="/forgot-user-id" element={user?<Navigate to="/" replace/>:<Recovery identity/>}/>
            <Route path="/messages" element={<Guard><Messages /></Guard>} />

            <Route
                element={
                    <Guard>
                        <Layout />
                    </Guard>
                }
            >

                <Route
                    index
                    element={<Home />}
                />


                <Route
                    path="/deposit"
                    element={
                        <Guard roles={['Admin']}>
                            <Deposit />
                        </Guard>
                    }
                />


                <Route
                    path="/members"
                    element={
                        <Guard roles={['Admin']}>
                            <Members />
                        </Guard>
                    }
                />


                <Route
                    path="/history"
                    element={<History />}
                />



                <Route
                    path="/download"
                    element={<DownloadPage />}
                />


                <Route
                    path="/notifications"
                    element={<Guard roles={['Admin','Member']}><Notifications/></Guard>}
                />
                <Route
                    path="/settings/*"
                    element={
                        <Guard roles={['Admin','Member']}>
                            <SettingsPage />
                        </Guard>
                    }
                />


                <Route
                    path="/activity"
                    element={
                        <Guard roles={['Admin']}>
                            <ActivityPage />
                        </Guard>
                    }
                />

            </Route>


            <Route
                path="*"
                element={
                    <Navigate
                        to={user ? '/' : '/login'}
                        replace
                    />
                }
            />

        </Routes></LanguageScope>

    );

}


export default function App() {

    return (

        <LanguageProvider><Connection/><AuthProvider>

            <CommitteeProvider><SocketProvider>

                <PageCache><MessageProvider>
                <BrowserRouter
                    future={{
                        v7_startTransition: true,
                        v7_relativeSplatPath: true
                    }}
                >

                    <Shell />

                </BrowserRouter>
                </MessageProvider></PageCache>

            </SocketProvider></CommitteeProvider>

        </AuthProvider></LanguageProvider>

    );

}
