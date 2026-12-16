import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useLanguage } from '@/features/languages/hooks';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { findUnlockBlocker } from '../utils';

const quoteList = (modules) => modules.map((module) => `“${module.title}”`).join(' and ');
const moduleWord = (modules) => (modules.length === 1 ? 'the module' : 'the modules');

// What has to be completed first, from findUnlockBlocker.
function unlockCondition(blocker) {
  if (!blocker) return 'after you complete the topics before this one';
  if (blocker.reason === 'topic' && blocker.topic) return `after you complete “${blocker.topic.title}”`;
  if (blocker.missingModules.length) {
    return `after you complete ${moduleWord(blocker.missingModules)} ${quoteList(blocker.missingModules)}`;
  }
  return 'once the modules before this one are complete';
}

// Small note on a topic whose quiz is still locked: what unlocks it, with a link to the topic to work on
// next (`showLink`). `what` names the locked thing ("Quiz", "Practice and interviews"). The lesson stays
// readable.
export function QuizLockedNote({
  languageId,
  concept,
  what = 'Quiz',
  showLink = true,
  showIcon = true,
  className,
}) {
  const { data: language } = useLanguage(languageId);
  const blocker = language ? findUnlockBlocker(language.modules, concept.topic_id) : null;
  const nextTopic = blocker?.topic;
  const hasLink = showLink && nextTopic && nextTopic.topic_id !== concept.topic_id;

  return (
    <p className={cn('flex items-start gap-2 text-sm text-muted-foreground', className)}>
      {showIcon && <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />}
      <span>
        {what} {what.includes(' and ') ? 'unlock' : 'unlocks'} {unlockCondition(blocker)}.
        {nextTopic && blocker.reason === 'module' && <> Your next step is “{nextTopic.title}”.</>}{' '}
        {hasLink && (
          <Link
            to={routes.topic(languageId, nextTopic.topic_id)}
            className="font-medium whitespace-nowrap text-track-ink underline-offset-2 hover:underline"
          >
            Go to {blocker.reason === 'topic' ? 'it' : 'that topic'} →
          </Link>
        )}
      </span>
    </p>
  );
}
