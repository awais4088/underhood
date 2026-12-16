import { Link, NavLink } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { APP_NAME } from '@/lib/constants';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';

const navLinkClass = ({ isActive }) =>
  cn(
    'rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-accent',
    isActive ? 'font-medium text-foreground' : 'text-muted-foreground',
  );

// The bar at the top of every page. Track pages pass `leading` (the sidebar toggle) and `isTrackPage`:
// their navigation and track switcher live in the sidebar, and the bar spans the full width.
export function AppHeader({ leading, isTrackPage = false }) {
  return (
    <header className="sticky top-0 z-40 h-14 border-b bg-background/90 backdrop-blur">
      <div className={cn('flex h-full items-center gap-2 px-4', !isTrackPage && 'mx-auto max-w-6xl')}>
        {leading}
        <Link to={routes.dashboard()} aria-label={`${APP_NAME} home`} className="mr-1 rounded-md">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1">
          <NavLink to={routes.dashboard()} end className={navLinkClass}>
            Dashboard
          </NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {!isTrackPage && <LanguageSwitcher />}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
