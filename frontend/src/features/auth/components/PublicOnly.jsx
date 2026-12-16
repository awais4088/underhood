import { Navigate, Outlet } from 'react-router-dom';
import { routes } from '@/lib/routes';
import { AUTH_STATUS } from '../constants';
import { useAuth } from '../hooks';

// Sign-in and sign-up: once signed in (just now, or already), go on to where the new session should
// start (`redirectTo`, set by the form), else Home.
export function PublicOnly() {
  const { status, redirectTo } = useAuth();
  if (status === AUTH_STATUS.SIGNED_IN) return <Navigate to={redirectTo ?? routes.home()} replace />;
  return <Outlet />;
}
