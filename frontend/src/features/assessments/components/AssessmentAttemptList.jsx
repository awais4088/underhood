import { Link } from 'react-router-dom';
import { AttemptStatusBadge } from '@/components/common/AttemptStatusBadge';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { formatDate } from '@/lib/format';
import { routes } from '@/lib/routes';

// Past assessment attempts of a topic, newest first. Scores are colored against the pass mark.
export function AssessmentAttemptList({ languageId, attempts, passThreshold }) {
  if (attempts.length === 0) return null;
  return (
    <ul className="divide-y rounded-lg border">
      {attempts.map((attempt) => (
        <li key={attempt.id}>
          <Link
            to={routes.assessment(languageId, attempt.id)}
            className="flex items-center justify-between gap-2 px-4 py-2 hover:bg-accent"
          >
            <span className="text-sm">{formatDate(attempt.created_at)}</span>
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
