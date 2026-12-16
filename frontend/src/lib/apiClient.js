// Small fetch wrapper used by every API call.
// VITE_API_URL is empty in development, so calls go through the Vite proxy (/api -> the backend).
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

export async function apiRequest(path, { method = 'GET', params, body, signal } = {}) {
  let res;
  try {
    res = await fetch(buildUrl(path, params), {
      method,
      signal,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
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

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
};
