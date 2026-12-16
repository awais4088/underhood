import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { useCurrentUser } from '@/features/auth/hooks';
import { afterOnboardingPath, needsOnboarding } from '@/features/auth/utils';
import { APP_NAME } from '@/lib/constants';
import { routes } from '@/lib/routes';
import { OnboardingFlow } from '../components/OnboardingFlow';

// After sign-up (or for anyone without a learning profile): a few questions, then on to `?next=` or Home.
// Once the profile is saved the user has `onboarded: true` and this page redirects.
export function OnboardingPage() {
  const user = useCurrentUser();
  const [searchParams] = useSearchParams();
  if (!needsOnboarding(user)) return <Navigate to={afterOnboardingPath(searchParams.get('next'))} replace />;

  return (
    <div className="relative isolate min-h-svh overflow-hidden">
      <div
        aria-hidden
        className="absolute top-[-16rem] left-1/2 -z-10 h-[30rem] w-[56rem] -translate-x-1/2 rounded-full bg-brand/15 blur-3xl"
      />
      <header className="mx-auto flex h-16 max-w-3xl items-center justify-between px-5">
        <Link to={routes.landing()} aria-label={`${APP_NAME} home`} className="rounded-md">
          <Logo alwaysShowName />
        </Link>
        <ThemeToggle />
      </header>
      <main className="mx-auto max-w-2xl px-5 pt-8 pb-16 sm:pt-14">
        <p className="mb-6 text-sm text-muted-foreground">
          Welcome, <span className="font-medium text-foreground">{user.name}</span>. A few quick questions
          first.
        </p>
        <OnboardingFlow />
      </main>
    </div>
  );
}
