import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth/hooks';
import { UserMenu } from '@/features/auth/components/UserMenu';
import { HowItWorksButton } from '@/features/onboarding/components/HowItWorksButton';
import { APP_NAME } from '@/lib/constants';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';

// The bar at the top of every app page: logo (Home), track switcher, "How it works", the theme and the
// user menu. Track pages pass `leading` (the sidebar toggle) and `isTrackPage`: their track switcher and
// navigation live in the sidebar, and the bar spans the full width. Signed out (a 404 page), it offers
// "Sign in" instead of the app's controls.
export function AppHeader({ leading, isTrackPage = false }) {
  const user = useCurrentUser();

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-border/60 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/65">
      <div className={cn('flex h-full items-center gap-2 px-4', !isTrackPage && 'mx-auto max-w-6xl sm:px-6')}>
        {leading}
        <Link
          to={user ? routes.home() : routes.landing()}
          aria-label={`${APP_NAME} home`}
          className="mr-1 shrink-0 rounded-md"
        >
          <Logo />
        </Link>
        <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
          {user ? (
            <>
              {!isTrackPage && <LanguageSwitcher className="min-w-0" />}
              <HowItWorksButton />
              <ThemeToggle />
              <UserMenu />
            </>
          ) : (
            <>
              <ThemeToggle />
              <Button asChild variant="outline" size="sm">
                <Link to={routes.login()}>Sign in</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
