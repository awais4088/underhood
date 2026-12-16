import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { routes } from '@/lib/routes';
import { AUTH_STATUS } from '../constants';
import { useAuth } from '../hooks';

// Signed-in pages: a signed-out visitor (or an expired session) goes to sign in, then comes back here.
// Signing out on purpose goes to the landing page instead (`signedOutTo`).
export function RequireAuth() {
  const { status, signedOutTo } = useAuth();
  const { pathname, search } = useLocation();
  if (status !== AUTH_STATUS.SIGNED_IN) {
    return <Navigate to={signedOutTo ?? routes.login({ next: `${pathname}${search}` })} replace />;
  }
  return <Outlet />;
}
