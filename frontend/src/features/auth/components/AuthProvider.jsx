import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { onSessionExpired, setAccessToken } from '@/lib/authSession';
import { routes } from '@/lib/routes';
import { authApi } from '../api';
import { AUTH_STATUS } from '../constants';
import { AuthContext, useLastPathTracking } from '../hooks';
import { AuthSplash } from './AuthSplash';

const SIGNED_OUT = { status: AUTH_STATUS.SIGNED_OUT, user: null, redirectTo: null, signedOutTo: null };
const AUTH_PAGES = ['/login', '/signup'];

// Holds the session: restores it from the refresh cookie on page load (a splash shows meanwhile), keeps
// the access token in memory (lib/authSession.js), and signs out locally when the API says the session
// is over (the route guards then send the learner to sign in). `redirectTo` is where the sign-in or
// sign-up page goes once a new session starts (PublicOnly); `signedOutTo` is where a signed-in page goes
// after signing out on purpose (RequireAuth).
export function AuthProvider({ children }) {
  const [state, setState] = useState({ ...SIGNED_OUT, status: AUTH_STATUS.LOADING });
  const queryClient = useQueryClient();
  const { pathname } = useLocation();
  const flushLastPath = useLastPathTracking(state.user);

  useEffect(() => {
    let isActive = true;
    authApi
      .refresh()
      .then(
        (session) =>
          isActive && setState({ ...SIGNED_OUT, status: AUTH_STATUS.SIGNED_IN, user: session.user }),
      )
      .catch(() => isActive && setState(SIGNED_OUT));
    return () => {
      isActive = false;
    };
  }, []);

  useEffect(
    () =>
      onSessionExpired(() => {
        setState(SIGNED_OUT);
        queryClient.cancelQueries();
        queryClient.clear();
      }),
    [queryClient],
  );

  // The redirect after signing in is used once: forget it when the learner has left the form
  // (adjusting state while rendering, as React recommends over an effect).
  const isOnAuthPage = AUTH_PAGES.includes(pathname);
  if (!isOnAuthPage && state.redirectTo) setState({ ...state, redirectTo: null });
  // Likewise the landing page after signing out, once it is reached.
  if (state.signedOutTo && pathname === state.signedOutTo) setState({ ...state, signedOutTo: null });

  const startSession = useCallback((session, redirectTo) => {
    setAccessToken(session.access_token);
    setState({ ...SIGNED_OUT, status: AUTH_STATUS.SIGNED_IN, user: session.user, redirectTo });
  }, []);

  const updateUser = useCallback((user) => setState((current) => ({ ...current, user })), []);

  // Signing out on purpose (menu, deleted account): RequireAuth then goes to the landing page instead of
  // sign-in. (Navigating first wouldn't do: the router commits navigations in a transition, so the
  // signed-out state would render on the old page first.)
  const signOutLocally = useCallback(() => {
    setAccessToken(null);
    setState({ ...SIGNED_OUT, signedOutTo: routes.landing() });
  }, []);

  const value = useMemo(
    () => ({ ...state, startSession, updateUser, signOutLocally, flushLastPath }),
    [state, startSession, updateUser, signOutLocally, flushLastPath],
  );

  return (
    <AuthContext.Provider value={value}>
      {state.status === AUTH_STATUS.LOADING ? <AuthSplash /> : children}
    </AuthContext.Provider>
  );
}
