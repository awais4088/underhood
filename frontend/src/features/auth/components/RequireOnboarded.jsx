import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCurrentUser } from '../hooks';
import { needsOnboarding, onboardingPath } from '../utils';

// App pages need the learning profile: without it the learner fills it in first, then comes back here.
export function RequireOnboarded() {
  const user = useCurrentUser();
  const { pathname, search } = useLocation();
  if (needsOnboarding(user)) return <Navigate to={onboardingPath(`${pathname}${search}`)} replace />;
  return <Outlet />;
}
