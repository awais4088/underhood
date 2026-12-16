import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StartInterviewButton } from '@/features/interviews/components/StartInterviewButton';
import { TOPIC_TABS } from '@/features/topics/constants';
import { routes } from '@/lib/routes';
import { needsWorkReasons } from '../utils';

// Topics that want something done, one action each: "Ready to interview" (complete, no interview yet)
// and "Needs work" (quiz not passed after an attempt, or a low interview or coding score). Shows at most
// `limit` rows with a link to `moreTo` for the rest; renders nothing when the list is empty.
export function NeedsAttentionList({ language, limit = Infinity, moreTo }) {
  const rows = [
    ...language.awaiting_interviews.map((topic) => ({ kind: 'ready', topic })),
    ...language.needs_improvement.map((topic) => ({ kind: 'work', topic })),
  ];
  if (rows.length === 0) return null;
  const visibleRows = rows.slice(0, limit);

  return (
    <section aria-labelledby="needs-attention-heading" className="space-y-2">
      <h2 id="needs-attention-heading" className="text-lg font-semibold">
        Needs attention
      </h2>
      <ul className="divide-y rounded-xl border bg-card shadow-xs">
        {visibleRows.map(({ kind, topic }) => (
          <li
            key={`${kind}-${topic.topic_id}`}
            className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
          >
            <div className="min-w-0 flex-1 basis-56 text-sm">
              <span className="text-muted-foreground">
                {kind === 'ready' ? 'Ready to interview: ' : 'Needs work: '}
              </span>
              <Link to={routes.topic(language.id, topic.topic_id)} className="font-medium hover:underline">
                {topic.title}
              </Link>
              {kind === 'work' && (
                <span className="block text-xs text-muted-foreground">
                  {needsWorkReasons(topic).join(' · ')}
                </span>
              )}
            </div>
            {kind === 'ready' ? (
              <StartInterviewButton
                languageId={language.id}
                topicIds={[topic.topic_id]}
                size="sm"
                variant="outline"
              />
            ) : (
              <Button asChild size="sm" variant="outline">
                <Link
                  to={routes.topic(language.id, topic.topic_id, {
                    tab: topic.assessment_passed ? TOPIC_TABS.INTERVIEW : TOPIC_TABS.QUIZ,
                  })}
                >
                  {topic.assessment_passed ? 'Interview again' : 'Retake quiz'}
                </Link>
              </Button>
            )}
          </li>
        ))}
      </ul>
      {moreTo && rows.length > visibleRows.length && (
        <Link to={moreTo} className="inline-flex items-center gap-1 text-sm text-track-ink hover:underline">
          See all {rows.length} on the Progress page <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      )}
    </section>
  );
}
