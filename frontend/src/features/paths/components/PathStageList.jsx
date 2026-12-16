import { Link } from 'react-router-dom';
import { Check, Lock } from 'lucide-react';
import { moduleEntryTopic, moduleUnlockHint } from '@/features/languages/utils';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

// The stages of a personal path in order, joined by a line: number (a check once complete, a lock while
// locked), title, one-line summary and topics complete. Each links to the topic to continue with.
export function PathStageList({ languageId, stages }) {
  return (
    <ol className="grid gap-x-6 gap-y-1 md:grid-cols-2">
      {stages.map((stage, index) => (
        <li key={stage.id}>
          <StageRow languageId={languageId} stage={stage} position={index + 1} />
        </li>
      ))}
    </ol>
  );
}

function StageRow({ languageId, stage, position }) {
  const completeCount = stage.topics.filter((topic) => topic.assessment_passed).length;
  const isComplete = stage.topics.length > 0 && completeCount === stage.topics.length;
  const isLocked = stage.unlocked === false;
  const entryTopic = moduleEntryTopic(stage);
  const unlockHint = isLocked ? moduleUnlockHint(stage, 'stage') : null;
  if (!entryTopic) return null;

  return (
    <Link
      to={routes.topic(languageId, entryTopic.topic_id)}
      title={unlockHint ?? undefined}
      className="group flex items-start gap-3 rounded-lg px-2 py-2 outline-none hover:bg-track/6 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span
        className={cn(
          'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums',
          isComplete && 'bg-success/15 text-success',
          !isComplete && !isLocked && 'bg-track/15 text-track-ink',
          isLocked && 'bg-muted text-muted-foreground',
        )}
      >
        {isComplete ? (
          <Check className="size-4" aria-hidden />
        ) : isLocked ? (
          <Lock className="size-3.5" aria-hidden />
        ) : (
          position
        )}
        <span className="sr-only">
          Stage {position}
          {isComplete ? ', complete' : isLocked ? ', locked' : ''}
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            'block leading-snug font-medium group-hover:underline',
            isLocked && 'text-muted-foreground',
          )}
        >
          {stage.title}
        </span>
        {stage.summary && (
          <span className="line-clamp-2 block text-sm text-muted-foreground">{stage.summary}</span>
        )}
        <span className="block text-xs text-muted-foreground tabular-nums">
          {completeCount}/{stage.topics.length} complete
        </span>
        {unlockHint && <span className="sr-only">{unlockHint}</span>}
      </span>
    </Link>
  );
}
