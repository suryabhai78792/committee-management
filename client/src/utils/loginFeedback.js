export function loginError(error) {
  const status = error?.response?.status;
  if (status === 401 || status === 403) return 'Check your username, password and selected role.';
  if (status === 429) return 'Too many sign-in attempts. Please try again later.';
  if (status >= 500) return 'The sign-in service is unavailable. Please try again later.';
  if (status === 400) return 'Enter your username, password and role.';
  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return 'The sign-in request timed out. Please try again.';
  }
  if (error?.code === 'ERR_NETWORK' || (error?.request && !error.response)) {
    return 'Cannot reach the sign-in service. Check your connection and try again.';
  }
  if (['SecurityError', 'QuotaExceededError'].includes(error?.name)) {
    return 'Browser storage is unavailable. Allow site storage to sign in.';
  }
  if (error?.code === 'INVALID_LOGIN_RESPONSE' || status === 404) {
    return 'Unexpected sign-in response. Please contact your administrator.';
  }
  return 'Sign-in could not finish. Please reload and try again.';
}

export function validateLogin(data, role) {
  if (typeof data?.token !== 'string' || !data.token.trim() || !data.user?.id ||
      data.user.role !== role || typeof data.sessionId !== 'string' || !data.sessionId.trim() ||
      !Number.isFinite(Date.parse(data.expiresAt))) {
    throw Object.assign(new Error('Invalid sign-in response'), { code: 'INVALID_LOGIN_RESPONSE' });
  }
}
