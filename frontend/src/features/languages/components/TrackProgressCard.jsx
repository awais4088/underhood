import { Link } from 'react-router-dom';
import { History } from 'lucide-react';
import { ScoreMeter } from '@/components/common/ScoreMeter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { routes } from '@/lib/routes';
import { LEARNING_STATUS_LABELS } from '../constants';
import { NextTopicButton } from './NextTopicButton';

// Progress through the track, with links to the next recommended and the last visited topic.
export function TrackProgressCard({ language, lastVisitedTopic }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Progress</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ScoreMeter
          label={LEARNING_STATUS_LABELS[language.learning_status]}
          score={language.progress_percent}
          hint={`${language.completed_topics} of ${language.total_topics} topics passed · ${language.learned_topics} marked learned`}
        />
        <p className="text-sm">
          <span className="text-muted-foreground">Current module: </span>
          {language.current_module ?? '—'}
        </p>
        <div className="flex flex-wrap gap-2">
          <NextTopicButton languageId={language.id} nextTopic={language.next_topic} />
          {lastVisitedTopic && lastVisitedTopic.topic_id !== language.next_topic?.topic_id && (
            <Button asChild variant="outline">
              <Link to={routes.topic(language.id, lastVisitedTopic.topic_id)}>
                <History /> Back to {lastVisitedTopic.title}
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
