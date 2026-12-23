
import axios from 'axios';

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    'http://localhost:5000/api',

  timeout: 15000
});


// Attach JWT token to every API request
api.interceptors.request.use(
  config => {
    if ((config.financialGuard && !config.financialGuard()) ||
        (config.financialSession && config.financialSession !== localStorage.getItem('committee_session_id'))) {
      throw new Error('Financial session changed');
    }
    const token = localStorage.getItem(
      'committee_token'
    );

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

    const currentToken =
      localStorage.getItem('committee_token');

    const requestToken =
      error.config?.headers?.Authorization;

    if (
      status === 401 &&
      !requestUrl.endsWith('/auth/login') &&
      currentToken &&
      requestToken === `Bearer ${currentToken}`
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
