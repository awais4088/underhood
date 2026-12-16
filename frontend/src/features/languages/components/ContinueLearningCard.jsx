import { Link } from 'react-router-dom';
import { History, PartyPopper } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';
import { NextTopicButton } from './NextTopicButton';

// The one main action of the track overview: the next topic to study, plus a way back to the topic
// visited last. Once every topic is passed, points to the Interview Center instead.
export function ContinueLearningCard({ language, lastVisitedTopic }) {
  const { next_topic: nextTopic } = language;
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
            {language.completed_topics === 0 ? 'Start here' : 'Continue learning'}
          </h2>
          <p className="text-lg font-semibold">{nextTopic.title}</p>
          <p className="text-sm text-muted-foreground">Module: {nextTopic.module_title}</p>
        </div>
      ) : (
        <div className="flex min-w-0 items-center gap-3">
          <PartyPopper className="size-6 text-track-ink" aria-hidden />
          <div>
            <h2 id="continue-learning-heading" className="font-semibold">
              You've passed every topic in this track
            </h2>
            <p className="text-sm text-muted-foreground">
              Practice mock interviews to become interview ready.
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
        {nextTopic ? (
          <NextTopicButton
            languageId={language.id}
            nextTopic={nextTopic}
            label={language.completed_topics === 0 ? 'Start' : 'Continue'}
          />
        ) : (
          <Button asChild className="bg-track text-track-foreground hover:bg-track/90">
            <Link to={routes.interviewCenter(language.id)}>Open the Interview Center</Link>
          </Button>
        )}
      </div>
    </section>
  );
}
