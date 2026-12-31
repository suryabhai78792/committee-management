import {PendingHome,useCommittee} from './CommitteeContext';
import {currentToken} from '../universal-auth/vault';

import {
    createContext,
    useContext,
    useEffect,
    useState
} from 'react';

import { io } from 'socket.io-client';

import { useAuth } from './AuthContext';

import api from '../services/api';


const SocketContext = createContext(null);


// Use the same backend origin as the API
function getSocketURL() {

    const configuredURL =
        import.meta.env.VITE_SOCKET_URL ||
        api.defaults.baseURL;

    return new URL(
        configuredURL,
        window.location.origin
    ).origin;

}


export function SocketProvider({ children }) {

    const {
        user,
        token,
        sessionId,
        loading,
        authError,
        clearAuth,
        restoreSession
    } = useAuth();

    const selection = useCommittee();
    const userId = user?.id;

    const role = user?.role;

    const [connection, setConnection] =
        useState(null);

    const [status, setStatus] =
        useState('disconnected');

    const [readyInfo, setReadyInfo] =
        useState(null);

    const [socketError, setSocketError] =
        useState(null);


    useEffect(() => {

        setConnection(null);

        setReadyInfo(null);

        setSocketError(null);


        if (
            loading ||
            authError ||
            !userId ||
            !token ||
            !sessionId
        ) {

            setStatus('disconnected');

            return;

        }


        let disposed = false;

        let pageSuspended = false;

        let sessionRevoked = false;


        const socket = io(getSocketURL(), {

            autoConnect: false,

            forceNew: true,
            // Try the final transport first, retaining polling for proxies
            // without WebSocket upgrade support. Still wait for socket:ready.
            transports: ['websocket','polling'],
            tryAllTransports: true,

            auth: {
                committeeId: selection?.id,
                token
            },

            reconnection: true,

            reconnectionAttempts: Infinity,

            reconnectionDelay: 1000,

            reconnectionDelayMax: 10000,

            randomizationFactor: 0.5,

            timeout: 10000

        });


        setConnection({
            socket,
            token,
            sessionId
        });


        // Prevent old sessions from changing new state
        function isCurrentSession() {

            return (
                !disposed &&
                !sessionRevoked &&
                currentToken() === token
            );

        }


        function canConnect() {

            return (
                isCurrentSession() &&
                !pageSuspended &&
                navigator.onLine &&
                document.visibilityState === 'visible'
            );

        }


        // Connect only while the app is visible
        function synchronizeConnection() {

            if (!isCurrentSession()) {

                socket.disconnect();

                return;

            }


            if (!canConnect()) {

                socket.disconnect();

                setReadyInfo(null);

                setStatus(
                    navigator.onLine
                        ? 'background'
                        : 'offline'
                );

                return;

            }


            if (
                !socket.connected &&
                !socket.active
            ) {

                setStatus('connecting');

                socket.connect();

            }

        }


        // Transport connected, awaiting authorization
        function handleConnect() {

            if (!canConnect()) {

                socket.disconnect();

                return;

            }

            setStatus('initializing');

            setSocketError(null);

        }


        // Backend has authorized application rooms
        function handleReady(data) {

            if (!canConnect()) {

                socket.disconnect();

                return;

            }


            if (
                String(data?.userId) !== String(userId) ||
                data?.role !== role ||
                !data?.committeeId || data.committeeId !== selection?.id
            ) {

                socket.disconnect();

                setReadyInfo(null);

                setStatus('error');

                setSocketError(
                    'Invalid socket authorization'
                );

                return;

            }


            selection?.confirm();
            setReadyInfo({

                userId: String(data.userId),

                role: data.role,

                committeeId:
                    String(data.committeeId)

            });

            setSocketError(null);

            setStatus('ready');

        }


        function handleDisconnect(reason) {

            if (!isCurrentSession()) return;

            setReadyInfo(null);

            // Socket.IO does not retry an explicit server disconnect.
            if (reason === 'io server disconnect' && canConnect()) {
                void restoreSession();
                return;
            }


            if (!navigator.onLine) {

                setStatus('offline');

            } else if (
                pageSuspended ||
                document.visibilityState !== 'visible'
            ) {

                setStatus('background');

            } else if (socket.active) {

                setStatus('reconnecting');

            } else {

                setStatus('disconnected');

            }

        }


        function handleConnectError(error) {

            if (!isCurrentSession()) return;

            setReadyInfo(null);

            if (error?.message==='Committee not found') selection?.lock();
            // A disconnected tab can miss session:revoked. Only an authenticated
            // HTTP 401 for the current token clears auth via the API interceptor.
            if (!socket.active && error?.message === 'Unauthorized socket connection') {
                void api.get('/auth/me').catch(() => {
                    // A transport failure is not proof of revocation.
                });
            }

            setSocketError(
                error?.message ||
                'Socket connection unavailable'
            );

            setStatus(
                !navigator.onLine
                    ? 'offline'
                    : socket.active
                        ? 'reconnecting'
                        : 'error'
            );

        }


        function handleReconnectAttempt() {

            if (!canConnect()) {

                socket.disconnect();

                return;

            }

            setStatus('reconnecting');

        }


        // Remote logout or confirmed session expiry
        function handleSessionRevoked() {

            if (!isCurrentSession()) return;

            sessionRevoked = true;

            socket.disconnect();

            setReadyInfo(null);

            setStatus('disconnected');

            void clearAuth();

        }


        function handlePageHide() {

            pageSuspended = true;

            synchronizeConnection();

        }


        function handlePageShow() {

            pageSuspended = false;

            synchronizeConnection();

        }


        // Register socket listeners
        socket.on(
            'connect',
            handleConnect
        );

        socket.on(
            'socket:ready',
            handleReady
        );

        socket.on(
            'disconnect',
            handleDisconnect
        );

        socket.on(
            'connect_error',
            handleConnectError
        );

        socket.on(
            'session:revoked',
            handleSessionRevoked
        );

        socket.io.on(
            'reconnect_attempt',
            handleReconnectAttempt
        );


        // Register application lifecycle listeners
        document.addEventListener(
            'visibilitychange',
            synchronizeConnection
        );

        window.addEventListener(
            'online',
            synchronizeConnection
        );

        window.addEventListener(
            'offline',
            synchronizeConnection
        );

        window.addEventListener(
            'pagehide',
            handlePageHide
        );

        window.addEventListener(
            'pageshow',
            handlePageShow
        );


        synchronizeConnection();


        // Complete cleanup on logout or session change
        return () => {

            disposed = true;


            document.removeEventListener(
                'visibilitychange',
                synchronizeConnection
            );

            window.removeEventListener(
                'online',
                synchronizeConnection
            );

            window.removeEventListener(
                'offline',
                synchronizeConnection
            );

            window.removeEventListener(
                'pagehide',
                handlePageHide
            );

            window.removeEventListener(
                'pageshow',
                handlePageShow
            );


            socket.off(
                'connect',
                handleConnect
            );

            socket.off(
                'socket:ready',
                handleReady
            );

            socket.off(
                'disconnect',
                handleDisconnect
            );

            socket.off(
                'connect_error',
                handleConnectError
            );

            socket.off(
                'session:revoked',
                handleSessionRevoked
            );

            socket.io.off(
                'reconnect_attempt',
                handleReconnectAttempt
            );

            socket.disconnect();

        };

    }, [
        userId,
        role,
        token,
        sessionId,
        loading,
        authError,
        clearAuth,
        restoreSession
    ]);


    const activeSocket =
        !loading &&
        !authError &&
        userId &&
        token &&
        connection?.token === token &&
        connection?.sessionId === sessionId

            ? connection.socket

            : null;


    const ready = Boolean(

        activeSocket &&
        activeSocket.connected &&
        status === 'ready' &&
        readyInfo

    );


    return (

        <SocketContext.Provider
            value={{

                socket: activeSocket,

                status: activeSocket
                    ? status
                    : 'disconnected',

                connected: Boolean(
                    activeSocket?.connected
                ),

                ready,

                committeeId: ready
                    ? readyInfo.committeeId
                    : null,

                error: activeSocket
                    ? socketError
                    : null

            }}
        >

            {selection && !selection.confirmed ? <PendingHome/> : children}

        </SocketContext.Provider>

    );

}


export function useSocket() {

    const context = useContext(SocketContext);

    if (!context) {

        throw new Error(
            'useSocket must be used inside SocketProvider'
        );

    }

    return context;

}
