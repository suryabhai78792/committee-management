
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef
} from 'react';

import { useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { validateLogin } from '../utils/loginFeedback.js';

import {
  getDeviceId,
  getDeviceName
} from '../utils/device';

const AuthContext = createContext(null);

const TOKEN_KEY = 'committee_token';
const USER_KEY = 'committee_user';
const SESSION_KEY = 'committee_session_id';
const EXPIRY_KEY = 'committee_session_expiry';


export function AuthProvider({ children }) {
  const queryClient = useQueryClient();

  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);

  const [authError, setAuthError] = useState(null);

  const [sessionId, setSessionId] = useState(null);

  const [token, setToken] = useState(null);

  const authVersion = useRef(0);


  // Clear local authentication and cached data
  const clearAuth = useCallback(async () => {
    authVersion.current += 1;

    for (const key of Object.keys(sessionStorage)) if (key.startsWith('selection:')) sessionStorage.removeItem(key);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(EXPIRY_KEY);

    setUser(null);
    setToken(null);
    setSessionId(null);
    setAuthError(null);
    setLoading(false);

    const cancellation = queryClient.cancelQueries();

    queryClient.clear();

    await cancellation;

  }, [queryClient]);


  // Restore and verify existing session
  const restoreSession = useCallback(async () => {
    const version = ++authVersion.current;

    const savedToken = localStorage.getItem(TOKEN_KEY);

    setLoading(true);
    setAuthError(null);

    if (!savedToken) {
      await clearAuth();
      return;
    }

    try {
      const { data } = await api.get('/auth/me');

      if (
        version !== authVersion.current ||
        localStorage.getItem(TOKEN_KEY) !== savedToken
      ) {
        return;
      }

      localStorage.setItem(
        USER_KEY,
        JSON.stringify(data.user)
      );

      localStorage.setItem(
        SESSION_KEY,
        data.sessionId
      );

      localStorage.setItem(
        EXPIRY_KEY,
        data.expiresAt
      );

      setUser(data.user);
      setToken(savedToken);
      setSessionId(data.sessionId);

    } catch (error) {
      if (version !== authVersion.current) return;

      if (error.response?.status === 401) {
        await clearAuth();

      } else {
        setAuthError(
          'Unable to verify session. Check your internet connection and try again.'
        );
      }

    } finally {
      if (version === authVersion.current) {
        setLoading(false);
      }
    }

  }, [clearAuth]);


  // Restore session when application starts
  useEffect(() => {
    restoreSession();

    return () => {
      authVersion.current += 1;
    };

  }, [restoreSession]);


  // A cached PWA can start offline. Reverify before mounting the scoped Outbox.
  useEffect(() => {
    if (!authError || loading) return;
    function retryOnline() {
      if (localStorage.getItem(TOKEN_KEY)) void restoreSession();
    }
    window.addEventListener('online', retryOnline);
    return () => window.removeEventListener('online', retryOnline);
  }, [authError, loading, restoreSession]);

  // Handle expired or revoked sessions
  useEffect(() => {
    function handleUnauthorized() {
      void clearAuth();
    }

    window.addEventListener(
      'committee:unauthorized',
      handleUnauthorized
    );

    return () => {
      window.removeEventListener(
        'committee:unauthorized',
        handleUnauthorized
      );
    };

  }, [clearAuth]);


  // Synchronize authentication across browser tabs
  useEffect(() => {
    function handleStorage(event) {
      if (
        event.key !== TOKEN_KEY &&
        event.key !== null
      ) {
        return;
      }

      authVersion.current += 1;

      setUser(null);
      setToken(null);
      setSessionId(null);

      void queryClient.cancelQueries();
      queryClient.clear();

      if (!localStorage.getItem(TOKEN_KEY)) {
        setAuthError(null);
        setLoading(false);
      } else {
        void restoreSession();
      }
    }

    window.addEventListener(
      'storage',
      handleStorage
    );

    return () => {
      window.removeEventListener(
        'storage',
        handleStorage
      );
    };

  }, [queryClient, restoreSession]);


  // Login with device information
  async function login(credentials) {
    const version = ++authVersion.current;

    const { data } = await api.post(
      '/auth/login',
      {
        ...credentials,
        deviceId: getDeviceId(),
        deviceName: getDeviceName()
      }
    );

    if (version !== authVersion.current) {
      throw new Error('Login request was superseded');
    }

    validateLogin(data, credentials.role);
    await queryClient.cancelQueries();

    if (version !== authVersion.current) {
      throw new Error('Login request was superseded');
    }

    queryClient.clear();

    localStorage.setItem(
      USER_KEY,
      JSON.stringify(data.user)
    );

    localStorage.setItem(
      SESSION_KEY,
      data.sessionId
    );

    localStorage.setItem(
      EXPIRY_KEY,
      data.expiresAt
    );

    localStorage.setItem(
      TOKEN_KEY,
      data.token
    );

    setUser(data.user);
    setToken(data.token);
    setSessionId(data.sessionId);
    setAuthError(null);
    setLoading(false);

    return data.user;
  }


  // Logout current device session
  async function logout() {
    const currentToken =
      localStorage.getItem(TOKEN_KEY);

    try {
      if (currentToken) {
        await api.post('/auth/logout');
      }

    } catch (error) {
      console.error(
        'Logout API error:',
        error.message
      );

    } finally {
      if (
        localStorage.getItem(TOKEN_KEY) ===
        currentToken
      ) {
        await clearAuth();
      }
    }
  }


  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        sessionId,
        loading,
        authError,
        login,
        logout,
        clearAuth,
        restoreSession
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}


export const useAuth = () => useContext(AuthContext);
