import { Link } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useCurrentUser, useLogout } from '@/features/auth/hooks';
import { routes } from '@/lib/routes';
import { SettingsSection } from './SettingsSection';

// Name and email (read-only for now), sign out, and the legal pages.
export function AccountSection({ id }) {
  const user = useCurrentUser();
  const logout = useLogout();

  return (
    <SettingsSection id={id} title="Account" description="The details you signed up with.">
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div className="space-y-1">
          <dt className="text-muted-foreground">Name</dt>
          <dd className="font-medium break-words">{user.name}</dd>
        </div>
        <div className="space-y-1">
          <dt className="text-muted-foreground">Email</dt>
          <dd className="font-medium break-all">{user.email}</dd>
        </div>
      </dl>
      <Separator className="my-6" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <Link to={routes.terms()} className="underline underline-offset-4 hover:text-foreground">
            Terms of Service
          </Link>{' '}
          ·{' '}
          <Link to={routes.privacy()} className="underline underline-offset-4 hover:text-foreground">
            Privacy Policy
          </Link>
        </p>
        <Button variant="outline" onClick={() => logout.mutate()} disabled={logout.isPending}>
          <LogOut aria-hidden /> {logout.isPending ? 'Signing out…' : 'Sign out'}
        </Button>
      </div>
    </SettingsSection>
  );
}
