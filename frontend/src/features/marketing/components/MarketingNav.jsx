import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { BRAND_BUTTON_CLASSES } from '@/components/brand/brandClasses';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Button } from '@/components/ui/button';
import { useCurrentUser } from '@/features/auth/hooks';
import { safeNextPath } from '@/features/auth/utils';
import { APP_NAME } from '@/lib/constants';
import { routes } from '@/lib/routes';
import { getLastPath } from '@/lib/storage';
import { cn } from '@/lib/utils';
import { NAV_LINKS } from '../constants';

// Where "Open app" goes: the last page visited (this browser first, then the server), else Home.
const openAppPath = (user) =>
  safeNextPath(getLastPath(user.id)) ?? safeNextPath(user.last_path) ?? routes.home();

// Sticky, translucent bar of the public pages. `links` are the landing page's section anchors; other
// public pages (legal) link back to the landing page instead.
export function MarketingNav({ showSectionLinks = true }) {
  const user = useCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur-md supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link to={routes.landing()} aria-label={`${APP_NAME} home`} className="shrink-0 rounded-md">
          <Logo alwaysShowName />
        </Link>
        {showSectionLinks && (
          <nav aria-label="Sections" className="ml-6 hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          {user ? (
            <Button asChild size="sm" className={cn(BRAND_BUTTON_CLASSES)}>
              <Link to={openAppPath(user)}>
                Open app <ArrowRight aria-hidden />
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link to={routes.login()}>Sign in</Link>
              </Button>
              <Button asChild size="sm" className={BRAND_BUTTON_CLASSES}>
                <Link to={routes.signup()}>Start free</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
