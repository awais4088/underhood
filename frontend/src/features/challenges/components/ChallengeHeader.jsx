import { AttemptStatusBadge } from '@/components/common/AttemptStatusBadge';
import { Markdown } from '@/components/common/Markdown';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { ChallengeHints } from './ChallengeHints';

// Title, status (or score once completed), task description and hints of any practice exercise.
export function ChallengeHeader({ challenge }) {
  const spec = challenge.challenge;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">{spec.title}</h3>
        {challenge.status === ATTEMPT_STATUS.COMPLETED ? (
          <ScoreBadge label="Score" score={challenge.score} />
        ) : (
          <AttemptStatusBadge status={challenge.status} />
        )}
      </div>
      <Markdown>{spec.description}</Markdown>
      <ChallengeHints hints={spec.hints} />
    </>
  );
}
