import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';

export function LockedTopicNotice({ languageId, previousTopic }) {
  return (
    <EmptyState
      icon={Lock}
      title="This topic is locked"
      description="Pass the assessment of the topics before it to unlock it."
      action={
        previousTopic && (
          <Button asChild variant="outline">
            <Link to={routes.topic(languageId, previousTopic.topic_id)}>Go to {previousTopic.title}</Link>
          </Button>
        )
      }
    />
  );
}
