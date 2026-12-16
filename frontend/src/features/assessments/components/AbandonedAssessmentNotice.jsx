import { Link } from 'react-router-dom';
import { Ban } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { TOPIC_TABS } from '@/features/topics/constants';
import { routes } from '@/lib/routes';

// Shown for a quiz that was replaced by a newer attempt before it was submitted.
export function AbandonedAssessmentNotice({ languageId, topicId }) {
  return (
    <EmptyState
      icon={Ban}
      title="This quiz was stopped"
      description="You started a newer quiz, so this one can't be submitted and doesn't count toward your scores."
      action={
        <Button asChild variant="outline">
          <Link to={routes.topic(languageId, topicId, { tab: TOPIC_TABS.QUIZ })}>Go to the quiz</Link>
        </Button>
      }
    />
  );
}
