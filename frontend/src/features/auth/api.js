import { api, refreshSession } from '@/lib/apiClient';

// Accounts (docs/AUTH.md). Sign-up, sign-in and sign-out send no access token; they work with the
// refresh cookie, which the browser sends and stores itself.
export const authApi = {
  signup: ({ name, email, password, acceptTerms }) =>
    api.post(
      '/auth/signup',
      { name: name.trim(), email: email.trim(), password, accept_terms: acceptTerms },
      { authenticate: false },
    ),
  login: ({ email, password }) =>
    api.post('/auth/login', { email: email.trim(), password }, { authenticate: false }),
  // Restores the session from the refresh cookie (shared with the API client's own refreshes).
  refresh: () => refreshSession(),
  logout: () => api.post('/auth/logout', undefined, { authenticate: false }),
  // `keepalive` lets the request finish while the page closes.
  // Permanently deletes the account and every piece of learning data; needs the password again.
  deleteAccount: ({ password }) => api.deleteWithBody('/auth/me', { password }),
  saveLastPath: (path, { keepalive = false } = {}) => api.put('/auth/me/last-path', { path }, { keepalive }),
};
