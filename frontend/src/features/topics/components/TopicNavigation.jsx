import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';

export function TopicNavigation({ languageId, previousTopic, nextTopic }) {
  return (
    <nav aria-label="Topic navigation" className="mt-8 flex justify-between gap-2">
      {previousTopic ? (
        <Button asChild variant="ghost">
          <Link to={routes.topic(languageId, previousTopic.topic_id)}>
            <ChevronLeft /> {previousTopic.title}
          </Link>
        </Button>
      ) : (
        <span />
      )}
      {nextTopic && (
        <Button asChild variant="ghost">
          <Link to={routes.topic(languageId, nextTopic.topic_id)}>
            {nextTopic.title} <ChevronRight />
          </Link>
        </Button>
      )}
    </nav>
  );
}
