import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation, useSearchParams } from 'react-router-dom';
import { clearLastPaths, getLastPath, saveLastPath, saveLastTrackPath } from '@/lib/storage';
import { authApi } from './api';
import { AUTH_MODE, LAST_PATH_SAVE_DELAY_MS } from './constants';
import { afterAuthPath, createLastPathSaver, isAppPath, isTrackPath } from './utils';

// The session shared by the whole app, filled by AuthProvider:
// { status, user, redirectTo, startSession, updateUser, signOutLocally, flushLastPath }.
export const AuthContext = createContext(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}

// The signed-in user (null when signed out).
export const useCurrentUser = () => useAuth().user;

// Creates an account and signs in. The sign-up page's guard then moves on (onboarding, then Home).
export function useSignup() {
  const { startSession } = useAuth();
  return useMutation({
    mutationFn: authApi.signup,
    onSuccess: (session) =>
      startSession(session, afterAuthPath({ mode: AUTH_MODE.SIGNUP, user: session.user })),
  });
}

// Signs in, then returns to `?next=`, the last page visited or Home.
export function useLogin() {
  const { startSession } = useAuth();
  const [searchParams] = useSearchParams();
  const next = searchParams.get('next');
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (session) =>
      startSession(
        session,
        afterAuthPath({
          mode: AUTH_MODE.LOGIN,
          next,
          user: session.user,
          localLastPath: getLastPath(session.user.id),
        }),
      ),
  });
}

// Signs out from the user menu: saves the current page as `last_path`, ends the session on the server,
// forgets every cached response; RequireAuth then goes to the landing page.
export function useLogout() {
  const { flushLastPath, signOutLocally } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await flushLastPath();
      await authApi.logout().catch(() => {}); // never blocks signing out
      signOutLocally();
      queryClient.clear();
    },
  });
}

// Deletes the account (password confirmed), then signs out locally (RequireAuth goes to the landing page).
export function useDeleteAccount() {
  const { user, signOutLocally } = useAuth();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: authApi.deleteAccount,
    onSuccess: () => {
      clearLastPaths(user.id);
      signOutLocally();
      queryClient.clear();
    },
  });
}

// ---- client state ----

// Remembers the page the signed-in learner is on: in this browser at once (per user), and on the server
// after LAST_PATH_SAVE_DELAY_MS of quiet, or right away when the tab is hidden or closed. Returns
// `flush()` (a promise) for signing out.
export function useLastPathTracking(user) {
  const { pathname, search } = useLocation();
  const saverRef = useRef(null);
  const userId = user?.id ?? null;
  const initialPath = user?.last_path ?? null;
  const path = `${pathname}${search}`;

  useEffect(() => {
    if (userId === null) return undefined;
    const saver = createLastPathSaver({
      save: (lastPath, options) => authApi.saveLastPath(lastPath, options),
      delay: LAST_PATH_SAVE_DELAY_MS,
      initialPath,
    });
    saverRef.current = saver;
    const flushNow = () => saver.flush({ keepalive: true });
    const flushWhenHidden = () => document.visibilityState === 'hidden' && flushNow();
    window.addEventListener('pagehide', flushNow);
    document.addEventListener('visibilitychange', flushWhenHidden);
    return () => {
      window.removeEventListener('pagehide', flushNow);
      document.removeEventListener('visibilitychange', flushWhenHidden);
      saver.cancel();
      saverRef.current = null;
    };
    // The saver lives as long as the user's session; a new last_path from the server doesn't restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    if (userId === null || !isAppPath(path)) return;
    saveLastPath(userId, path);
    if (isTrackPath(path)) saveLastTrackPath(userId, path);
    saverRef.current?.schedule(path);
  }, [userId, path]);

  return useCallback(() => saverRef.current?.flush() ?? Promise.resolve(), []);
}

// Values and field errors of a small form. Errors show once the learner tries to submit, then update
// as they type. (Not on blur: a message appearing as focus leaves a field shifts the layout under the
// pointer, so the click that left the field can miss its target.) `submit()` returns true when the
// values pass `validate`.
export function useFormFields(initialValues, validate) {
  const [values, setValues] = useState(initialValues);
  const [wasSubmitted, setWasSubmitted] = useState(false);
  const [shakeSignal, setShakeSignal] = useState(0);
  const allErrors = validate(values);
  const errors = wasSubmitted ? allErrors : {};

  const setValue = useCallback(
    (field, value) => setValues((current) => ({ ...current, [field]: value })),
    [],
  );
  // Bumped on every failed submit (and by `shake()` when the server rejects the form) so the fields
  // in error shake again.
  const shake = useCallback(() => setShakeSignal((signal) => signal + 1), []);
  const submit = () => {
    setWasSubmitted(true);
    const isValid = Object.keys(allErrors).length === 0;
    if (!isValid) shake();
    return isValid;
  };

  return { values, errors, setValue, submit, shake, shakeSignal };
}
