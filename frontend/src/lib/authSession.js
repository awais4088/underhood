// The signed-in session as the API client sees it: the access token, kept in memory only (never in
// localStorage, docs/AUTH.md), and what to do when the session ends. AuthProvider (features/auth) fills
// it; apiClient reads it. No React here, so the API client stays plain JavaScript.

let accessToken = null;
let sessionExpiredHandler = null;

export const getAccessToken = () => accessToken;

export function setAccessToken(token) {
  accessToken = token ?? null;
}

// Called by apiClient when the server says the session is over (no valid token, refresh failed).
export function onSessionExpired(handler) {
  sessionExpiredHandler = handler;
  return () => {
    if (sessionExpiredHandler === handler) sessionExpiredHandler = null;
  };
}

export function endSession() {
  const hadSession = accessToken !== null;
  accessToken = null;
  if (hadSession) sessionExpiredHandler?.();
}
