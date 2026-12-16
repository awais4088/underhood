// Small fetch wrapper used by every API call. It sends the access token (lib/authSession.js) and the
// refresh cookie (same origin), and renews an expired access token once (docs/AUTH.md).
// VITE_API_URL is empty in development, so calls go through the Vite proxy (/api -> the backend).
import { endSession, getAccessToken, setAccessToken } from './authSession';
import { errorMessage } from './errors';

const BASE_URL = import.meta.env.VITE_API_URL ?? '';

// A failed request. `message` is always learner-friendly (lib/errors.js); `code` is the backend's code
// (e.g. "ai_not_configured", "ai_reply_too_long", "locked"); `data` keeps the full response for debugging.
// Status 0: the request never reached the server.
export class ApiError extends Error {
  constructor(status, data) {
    super('');
    this.name = 'ApiError';
    this.status = status;
    this.code = data?.code ?? null;
    this.data = data;
    this.message = errorMessage(this);
  }
}

// True for 4xx responses: the request itself was rejected (validation, conflict, not found), so sending
// it again unchanged won't help. Server, AI and network failures (5xx, status 0) are worth retrying.
export function isClientError(error) {
  return error?.status >= 400 && error?.status < 500;
}

function buildUrl(path, params) {
  const url = new URL(`${BASE_URL}/api${path}`, window.location.origin);
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });
  return url;
}

// Auth codes the API client handles itself (docs/AUTH.md).
const TOKEN_EXPIRED = 'token_expired';
const UNAUTHORIZED = 401;
// A 401 with another code (a wrong password when deleting the account) is about the request, not the session.
const isSessionOver = (error) =>
  error?.status === UNAUTHORIZED &&
  [null, 'auth_required', 'session_expired', TOKEN_EXPIRED].includes(error.code);
export const REFRESH_PATH = '/auth/refresh';

// One request. `authenticate: false` sends no access token and never refreshes or ends the session
// (sign-in, sign-up, refresh, sign-out and public endpoints). `keepalive` lets a request outlive the page.
async function send(path, { method = 'GET', params, body, signal, keepalive, authenticate = true }) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = authenticate ? getAccessToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(buildUrl(path, params), {
      method,
      signal,
      keepalive,
      credentials: 'same-origin',
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(0, null);
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    if (import.meta.env.DEV) console.warn(`API ${method} ${path} failed with ${res.status}`, data);
    throw new ApiError(res.status, data);
  }
  return data;
}

// The refresh in flight, shared by every caller: refresh tokens rotate, so two refreshes at once would
// spend the same cookie twice (and the server treats a reused token as theft).
let refreshInFlight = null;

// Gets a new access token with the refresh cookie and returns the session payload
// ({ access_token, user, ... }). Rejects with an ApiError (401 session_expired when signed out).
export function refreshSession() {
  if (!refreshInFlight) {
    refreshInFlight = send(REFRESH_PATH, { method: 'POST', authenticate: false })
      .then((session) => {
        setAccessToken(session.access_token);
        return session;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

// Sends a request; when the access token has expired, refreshes once and sends it again. A request the
// server still refuses ends the session locally (AuthProvider then sends the learner to sign in).
export async function apiRequest(path, options = {}) {
  const { authenticate = true } = options;
  const tokenUsed = getAccessToken();
  try {
    return await send(path, options);
  } catch (error) {
    if (!authenticate || !isSessionOver(error)) throw error;
    if (error.code !== TOKEN_EXPIRED) {
      endSession();
      throw error;
    }
  }
  try {
    // Another request may already have refreshed while this one was in flight.
    if (getAccessToken() === tokenUsed) await refreshSession();
    return await send(path, options);
  } catch (error) {
    if (isSessionOver(error)) endSession();
    throw error;
  }
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
  // DELETE with a JSON body (deleting the account sends the password).
  deleteWithBody: (path, body, options) => apiRequest(path, { ...options, method: 'DELETE', body }),
};
