import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';

// "Not found" with one way back: home by default, or `backTo` (e.g. the track) with `backLabel`.
export function NotFoundPage({
  title = 'Page not found',
  message = "This page doesn't exist.",
  backTo = routes.dashboard(),
  backLabel = 'Go to home',
}) {
  return (
    <EmptyState
      icon={SearchX}
      title={title}
      description={message}
      action={
        <Button asChild variant="outline">
          <Link to={backTo}>{backLabel}</Link>
        </Button>
      }
    />
  );
}
