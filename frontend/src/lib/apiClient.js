// Small fetch wrapper used by every API call.
// VITE_API_URL is empty in development, so calls go through the Vite proxy (/api -> the backend).
const BASE_URL = import.meta.env.VITE_API_URL ?? '';

// Shown when the request never reached the server. The port differs between setups, so it isn't named.
export const NETWORK_ERROR_MESSAGE = "Can't reach the Underhood server. Is it running? (make up)";

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = data?.code ?? null; // e.g. "ai_not_configured", "ai_error", "ai_rate_limited"
    this.data = data;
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

function errorMessage(data, status) {
  if (typeof data?.detail === 'string') return data.detail;
  if (Array.isArray(data?.detail)) return data.detail.map((d) => d.msg).join('; ');
  if (status >= 500) return `The server had a problem (${status}).`;
  return `Request failed (${status}).`;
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
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0, null);
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(errorMessage(data, res.status), res.status, data);
  return data;
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => apiRequest(path, { ...options, method: 'PUT', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
};
