import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { useLanguage } from '@/features/languages/hooks';
import { findTopic } from '@/features/languages/utils';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

function TopicLink({ languageId, topic, direction, isQuizLocked }) {
  const isNext = direction === 'next';
  return (
    <Link
      to={routes.topic(languageId, topic.topic_id)}
      className={cn(
        'flex max-w-[48%] items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-accent',
        isNext && 'ml-auto text-right',
      )}
    >
      {!isNext && <ChevronLeft className="size-4 shrink-0" aria-hidden />}
      <span className="min-w-0">
        <span
          className={cn('flex items-center gap-1 text-xs text-muted-foreground', isNext && 'justify-end')}
        >
          {isNext ? 'Next topic' : 'Previous topic'}
          {isQuizLocked && (
            <>
              <Lock className="size-3" aria-hidden /> quiz locked
            </>
          )}
        </span>
        <span className="line-clamp-1 font-medium">{topic.title}</span>
      </span>
      {isNext && <ChevronRight className="size-4 shrink-0" aria-hidden />}
    </Link>
  );
}

// Previous and next topic in learning order, at the bottom of a topic page. A topic whose quiz is still
// locked says so (its lesson is open).
export function TopicNavigation({ languageId, previousTopic, nextTopic }) {
  const { data: language } = useLanguage(languageId);
  if (!previousTopic && !nextTopic) return null;
  const isNextQuizLocked = Boolean(
    language && nextTopic && findTopic(language.modules, nextTopic.topic_id)?.unlocked === false,
  );

  return (
    <nav aria-label="Topics" className="mt-10 flex gap-2 border-t pt-6">
      {previousTopic && <TopicLink languageId={languageId} topic={previousTopic} direction="previous" />}
      {nextTopic && (
        <TopicLink
          languageId={languageId}
          topic={nextTopic}
          direction="next"
          isQuizLocked={isNextQuizLocked}
        />
      )}
    </nav>
  );
}
