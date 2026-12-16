import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { useCurrentUser } from '@/features/auth/hooks';
import { afterOnboardingPath, needsOnboarding } from '@/features/auth/utils';
import { APP_NAME } from '@/lib/constants';
import { routes } from '@/lib/routes';
import { OnboardingChat } from '../components/OnboardingChat';

// After sign-up (or for anyone without a learning profile): the onboarding chat, then on to `?next=` or
// Home. Once the profile is saved the user has `onboarded: true` and this page redirects.
export function OnboardingPage() {
  const user = useCurrentUser();
  const [searchParams] = useSearchParams();
  if (!needsOnboarding(user)) return <Navigate to={afterOnboardingPath(searchParams.get('next'))} replace />;
  const firstName = (user.name ?? '').trim().split(/\s+/)[0];

  return (
    <div className="relative isolate flex min-h-svh flex-col">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-16rem] left-1/2 h-[30rem] w-[56rem] -translate-x-1/2 rounded-full bg-brand/15 blur-3xl" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_60%_40%_at_50%_0%,black,transparent)] opacity-50" />
      </div>
      <header className="mx-auto flex h-16 w-full max-w-2xl items-center justify-between px-5">
        <Link to={routes.landing()} aria-label={`${APP_NAME} home`} className="rounded-md">
          <Logo alwaysShowName />
        </Link>
        <ThemeToggle />
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-4 sm:px-5 sm:pt-10">
        <h1 className="sr-only">Set up your learning profile</h1>
        <OnboardingChat firstName={firstName} />
      </main>
    </div>
  );
}
