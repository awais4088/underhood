import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { HowItWorksButton } from '@/features/onboarding/components/HowItWorksButton';
import { APP_NAME } from '@/lib/constants';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';

// The bar at the top of every page: logo (home), track switcher, "How it works" and the theme. Track
// pages pass `leading` (the sidebar toggle) and `isTrackPage`: their track switcher and navigation live
// in the sidebar, and the bar spans the full width.
export function AppHeader({ leading, isTrackPage = false }) {
  return (
    <header className="sticky top-0 z-40 h-14 border-b bg-background/90 backdrop-blur">
      <div className={cn('flex h-full items-center gap-2 px-4', !isTrackPage && 'mx-auto max-w-6xl')}>
        {leading}
        <Link to={routes.dashboard()} aria-label={`${APP_NAME} home`} className="mr-1 shrink-0 rounded-md">
          <Logo />
        </Link>
        <div className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
          {!isTrackPage && <LanguageSwitcher className="min-w-0" />}
          <HowItWorksButton />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
