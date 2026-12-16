import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { routes } from '@/lib/routes';

function TopicLink({ languageId, topic, direction }) {
  const isNext = direction === 'next';
  return (
    <Link
      to={routes.topic(languageId, topic.topic_id)}
      className={`flex max-w-[48%] items-center gap-2 rounded-lg border px-3 py-2 text-sm hover:bg-accent ${isNext ? 'ml-auto text-right' : ''}`}
    >
      {!isNext && <ChevronLeft className="size-4 shrink-0" aria-hidden />}
      <span className="min-w-0">
        <span className="block text-xs text-muted-foreground">
          {isNext ? 'Next topic' : 'Previous topic'}
        </span>
        <span className="line-clamp-1 font-medium">{topic.title}</span>
      </span>
      {isNext && <ChevronRight className="size-4 shrink-0" aria-hidden />}
    </Link>
  );
}

// Previous and next topic in learning order, at the bottom of a topic page.
export function TopicNavigation({ languageId, previousTopic, nextTopic }) {
  if (!previousTopic && !nextTopic) return null;
  return (
    <nav aria-label="Topics" className="mt-10 flex gap-2 border-t pt-6">
      {previousTopic && <TopicLink languageId={languageId} topic={previousTopic} direction="previous" />}
      {nextTopic && <TopicLink languageId={languageId} topic={nextTopic} direction="next" />}
    </nav>
  );
}
