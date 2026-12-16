import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { APP_NAME } from '@/lib/constants';
import { routes } from '@/lib/routes';
import { AuthBrandPanel } from './AuthBrandPanel';

// Sign-in and sign-up: the form on the left, the brand panel on the right (hidden on small screens).
export function AuthLayout({ title, description, children, footer }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <header className="flex items-center justify-between">
          <Link to={routes.landing()} aria-label={`${APP_NAME} home`} className="rounded-md">
            <Logo alwaysShowName />
          </Link>
          <ThemeToggle />
        </header>
        <main className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm space-y-8 motion-safe:animate-rise">
            <div className="space-y-2">
              <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
              {description && <p className="text-muted-foreground">{description}</p>}
            </div>
            {children}
            {footer && <div className="text-sm text-muted-foreground">{footer}</div>}
          </div>
        </main>
        <footer className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <Link to={routes.terms()} className="hover:text-foreground">
            Terms of Service
          </Link>
          <Link to={routes.privacy()} className="hover:text-foreground">
            Privacy Policy
          </Link>
        </footer>
      </div>
      <AuthBrandPanel />
    </div>
  );
}
