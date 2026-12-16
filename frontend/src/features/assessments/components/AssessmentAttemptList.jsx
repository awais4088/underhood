import { Link } from 'react-router-dom';
import { AttemptStatusBadge } from '@/components/common/AttemptStatusBadge';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';

// Why an attempt has no score, under its date.
const ATTEMPT_SUBTITLES = {
  [ATTEMPT_STATUS.IN_PROGRESS]: 'Not submitted yet. Your answers are saved.',
  [ATTEMPT_STATUS.ABANDONED]:
    "Stopped before it was submitted (a newer quiz replaced it), so it doesn't count.",
};

// Past quiz attempts of a topic, newest first. Scores are colored against the pass mark; stopped
// attempts are muted and say why.
export function AssessmentAttemptList({ languageId, attempts, passThreshold }) {
  if (attempts.length === 0) return null;
  return (
    <ul className="divide-y rounded-lg border">
      {attempts.map((attempt) => (
        <li key={attempt.id}>
          <Link
            to={routes.assessment(languageId, attempt.id)}
            className={cn(
              'flex items-center justify-between gap-2 px-4 py-2 hover:bg-accent',
              attempt.status === ATTEMPT_STATUS.ABANDONED && 'text-muted-foreground',
            )}
          >
            <span className="min-w-0 text-sm">
              <span className="block">{formatDate(attempt.created_at)}</span>
              {ATTEMPT_SUBTITLES[attempt.status] && (
                <span className="block text-xs text-muted-foreground">
                  {ATTEMPT_SUBTITLES[attempt.status]}
                </span>
              )}
            </span>
            {attempt.status === ATTEMPT_STATUS.COMPLETED ? (
              <ScoreBadge
                score={attempt.score}
                goodScore={passThreshold}
                label={attempt.passed ? 'Passed' : 'Not passed'}
              />
            ) : (
              <AttemptStatusBadge status={attempt.status} />
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
