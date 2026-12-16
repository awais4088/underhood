import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';
import { EmptyState } from '@/components/common/EmptyState';
import { SearchX } from 'lucide-react';

export function NotFoundPage({ message = "This page doesn't exist." }) {
  return (
    <EmptyState
      icon={SearchX}
      title="Page not found"
      description={message}
      action={
        <Button asChild variant="outline">
          <Link to={routes.dashboard()}>Go to the dashboard</Link>
        </Button>
      }
    />
  );
}
