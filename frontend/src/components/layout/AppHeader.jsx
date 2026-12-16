import { Link, NavLink, useMatch } from 'react-router-dom';
import { useLanguages } from '@/features/languages/hooks';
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

export function AppHeader() {
  const trackMatch = useMatch('/:languageId/*');
  const { data: languages } = useLanguages();
  // Only a known language makes this a track page; any other first segment is a 404.
  const matchedLanguageId = trackMatch?.params.languageId;
  const currentLanguageId = languages?.some((language) => language.id === matchedLanguageId)
    ? matchedLanguageId
    : undefined;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        <Link to={routes.dashboard()} aria-label={`${APP_NAME} home`} className="rounded-md">
          <Logo />
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1">
          <NavLink to={routes.dashboard()} end className={navLinkClass}>
            Dashboard
          </NavLink>
          {currentLanguageId && (
            <>
              <NavLink to={routes.track(currentLanguageId)} end className={navLinkClass}>
                Roadmap
              </NavLink>
              <NavLink to={routes.interviewCenter(currentLanguageId)} className={navLinkClass}>
                Interview Center
              </NavLink>
            </>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <LanguageSwitcher currentLanguageId={currentLanguageId} />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
