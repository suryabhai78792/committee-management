
import axios from 'axios';
import {connected,writable} from './connectivity';
import {currentToken} from '../universal-auth/vault';

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    'http://localhost:5000/api',

  timeout: 15000
});


// Attach JWT token to every API request
api.interceptors.request.use(
  config => {
    if(!connected()&&!['get','head'].includes(config.method))throw Error('Reconnect before submitting');
    if(!writable()&&!['get','head'].includes(config.method)&&
        !['/auth/login','/auth/renew','/auth/logout','/auth/pulse','/messages/sync','/corrections/preview'].includes(config.url))
      throw Error('Wait for access verification before submitting');
    if ((config.financialGuard && !config.financialGuard()) ||
        (config.financialSession && config.financialSession !== localStorage.getItem('committee_session_id'))) {
      throw new Error('Financial session changed');
    }
    const token = currentToken();
    config.headers['X-UA']='1';

    if (token) {
      config.headers.Authorization =
        `Bearer ${token}`;
    }

    return config;
  },

  error => Promise.reject(error)
);


// Handle expired or revoked sessions
api.interceptors.response.use(
  response => response,

  error => {
    const status = error.response?.status;

    const requestUrl =
      error.config?.url || '';

    const activeToken=currentToken();

    const requestToken =
      error.config?.headers?.Authorization;

    if (
      status === 401 &&
      !requestUrl.endsWith('/auth/login') &&
      activeToken &&
      requestToken === `Bearer ${activeToken}`
    ) {
      window.dispatchEvent(
        new CustomEvent('committee:unauthorized', {
          detail: {
            reason: 'session_invalid'
          }
        })
      );
    }

    return Promise.reject(error);
  }
);

export default api;
