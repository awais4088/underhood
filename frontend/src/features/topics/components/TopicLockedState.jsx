import { Link } from 'react-router-dom';
import { ArrowRight, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/features/languages/hooks';
import { routes } from '@/lib/routes';
import { findUnlockBlocker, unlockMessage } from '../utils';

// In place of the topic path, tabs and lesson of a locked topic: a locked topic is fully locked (no
// lesson, no "mark as read", no quiz, practice or interview). Says which topic to complete first
// (findUnlockBlocker, which follows module prerequisites) with one button that goes there.
export function TopicLockedState({ languageId, concept }) {
  const { data: language } = useLanguage(languageId);
  const blocker = language ? findUnlockBlocker(language.modules, concept.topic_id) : null;
  const blockerTopic = blocker?.topic;
  const { text, detail } = unlockMessage(blocker);

  return (
    <section
      aria-labelledby="topic-locked-title"
      className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card px-6 py-12 text-center"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-muted">
        <Lock className="size-6 text-muted-foreground" aria-hidden />
      </span>
      <h2 id="topic-locked-title" className="text-lg font-semibold">
        This topic is locked
      </h2>
      <div className="max-w-md space-y-1">
        <p>{language ? text : 'Checking what unlocks it…'}</p>
        {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {blockerTopic && (
          <Button asChild className="h-auto min-h-9 max-w-full py-2 whitespace-normal">
            <Link to={routes.topic(languageId, blockerTopic.topic_id)}>
              Go to “{blockerTopic.title}” <ArrowRight aria-hidden />
            </Link>
          </Button>
        )}
        <Button asChild variant="ghost">
          <Link to={routes.track(languageId)}>Back to overview</Link>
        </Button>
      </div>
    </section>
  );
}
