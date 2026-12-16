import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';
import { NotFoundPage } from './NotFoundPage';

const NOT_FOUND = 404;

// Shown by the router instead of its default "Unexpected Application Error!" screen when a page fails
// to load or render (e.g. after an app update, a page's code file is gone). The detail goes to the console.
export function RouteErrorPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === NOT_FOUND) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8">
        <NotFoundPage />
      </main>
    );
  }
  console.error('Page error:', error);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <EmptyState
        icon={AlertCircle}
        title="This page didn't load"
        description="Something went wrong while opening it. Reload the page to try again."
        action={
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button onClick={() => window.location.reload()}>
              <RefreshCw aria-hidden /> Reload page
            </Button>
            <Button asChild variant="ghost">
              <Link to={routes.dashboard()} reloadDocument>
                Go to home
              </Link>
            </Button>
          </div>
        }
      />
    </main>
  );
}
