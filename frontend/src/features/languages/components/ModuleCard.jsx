import { Link } from 'react-router-dom';
import { CheckCircle2, Lock } from 'lucide-react';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { moduleEntryTopic, moduleUnlockHint } from '../utils';

const CARD_CLASS =
  'group flex h-full w-full items-start gap-2.5 rounded-lg border bg-card px-3 py-2 text-left text-sm shadow-xs transition-colors outline-none hover:border-track/50 hover:bg-track/5 focus-visible:ring-2 focus-visible:ring-ring';

// A module on the track overview, linking to the topic to continue with. A locked module looks muted,
// says what unlocks it and links to its first topic, whose page says which topic to complete first.
export function ModuleCard({ languageId, module, position, unitWord }) {
  const completeCount = module.topics.filter((topic) => topic.assessment_passed).length;
  const isComplete = completeCount === module.topics.length;
  const entryTopic = moduleEntryTopic(module);
  const unlockHint = module.unlocked ? null : moduleUnlockHint(module, unitWord);

  if (!entryTopic) return null;
  return (
    <Link
      to={routes.topic(languageId, entryTopic.topic_id)}
      className={CARD_CLASS}
      title={unlockHint ?? undefined}
    >
      <span
        className={cn(
          'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums',
          module.unlocked ? 'bg-track/15 text-track-ink' : 'bg-muted text-muted-foreground',
        )}
      >
        {position}
      </span>
      <span className="min-w-0 flex-1 space-y-0.5">
        <span
          className={cn('line-clamp-2 leading-snug font-medium', !module.unlocked && 'text-muted-foreground')}
        >
          {module.title}
        </span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
          {isComplete && <CheckCircle2 className="size-3.5 text-success" aria-hidden />}
          {!module.unlocked && <Lock className="size-3.5" aria-hidden />}
          {!module.unlocked && 'Locked · '}
          {completeCount}/{module.topics.length} complete
        </span>
        {unlockHint && <span className="sr-only">{unlockHint}</span>}
      </span>
    </Link>
  );
}
