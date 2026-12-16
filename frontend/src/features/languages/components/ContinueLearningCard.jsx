import { Link } from 'react-router-dom';
import { ArrowRight, History, PartyPopper } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { unitLabels } from '@/features/paths/utils';
import { routes } from '@/lib/routes';

// The one main action of the track overview: the next topic to study, plus a way back to the topic
// visited last. Once every topic is complete, points to interviews instead.
export function ContinueLearningCard({ language, lastVisitedTopic }) {
  const { next_topic: nextTopic } = language;
  const hasStarted = language.completed_topics > 0 || language.learned_topics > 0;
  const showLastVisited = lastVisitedTopic && lastVisitedTopic.topic_id !== nextTopic?.topic_id;

  return (
    <section
      aria-labelledby="continue-learning-heading"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-l-4 border-l-track bg-card p-4 shadow-xs"
    >
      {nextTopic ? (
        <div className="min-w-0 space-y-0.5">
          <h2
            id="continue-learning-heading"
            className="text-xs font-medium tracking-wide text-muted-foreground uppercase"
          >
            {hasStarted ? 'Continue learning' : 'Start here'}
          </h2>
          <p className="text-lg font-semibold">{nextTopic.title}</p>
          <p className="text-sm text-muted-foreground">
            {unitLabels(language).singular}: {nextTopic.module_title}
          </p>
        </div>
      ) : (
        <div className="flex min-w-0 items-center gap-3">
          <PartyPopper className="size-6 text-track-ink" aria-hidden />
          <div>
            <h2 id="continue-learning-heading" className="font-semibold">
              Every topic in this track is complete
            </h2>
            <p className="text-sm text-muted-foreground">
              Keep taking mock interviews to make your topics interview-ready.
            </p>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {showLastVisited && (
          <Button asChild variant="ghost">
            <Link to={routes.topic(language.id, lastVisitedTopic.topic_id)}>
              <History aria-hidden /> Back to {lastVisitedTopic.title}
            </Link>
          </Button>
        )}
        <Button asChild className="bg-track text-track-foreground hover:bg-track/90">
          {nextTopic ? (
            <Link to={routes.topic(language.id, nextTopic.topic_id)}>
              {hasStarted ? 'Continue' : 'Start'} <ArrowRight aria-hidden />
            </Link>
          ) : (
            <Link to={routes.interviewCenter(language.id)}>Go to interviews</Link>
          )}
        </Button>
      </div>
    </section>
  );
}
