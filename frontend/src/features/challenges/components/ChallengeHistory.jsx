import { ScoreBadge } from '@/components/common/ScoreBadge';
import { AttemptStatusBadge } from '@/components/common/AttemptStatusBadge';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

// Past challenge attempts for the topic; selecting one opens it.
export function ChallengeHistory({ challenges, selectedChallengeId, onSelect }) {
  if (challenges.length <= 1) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-muted-foreground">Your challenges</h3>
      <ul className="divide-y rounded-lg border">
        {challenges.map((challenge) => (
          <li key={challenge.id}>
            <button
              type="button"
              onClick={() => onSelect(challenge.id)}
              aria-current={challenge.id === selectedChallengeId}
              className={cn(
                'flex w-full items-center justify-between gap-2 px-4 py-2 text-left text-sm hover:bg-accent',
                challenge.id === selectedChallengeId && 'bg-accent',
              )}
            >
              <span className="min-w-0">
                <span className="block truncate">{challenge.challenge.title}</span>
                <span className="text-xs text-muted-foreground">{formatDate(challenge.created_at)}</span>
              </span>
              {challenge.status === ATTEMPT_STATUS.COMPLETED ? (
                <ScoreBadge score={challenge.score} />
              ) : (
                <AttemptStatusBadge status={challenge.status} />
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
