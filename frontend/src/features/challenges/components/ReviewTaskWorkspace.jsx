import { Send } from 'lucide-react';
import { CharacterCount } from '@/components/common/CharacterCount';
import { CodeEditor } from '@/components/common/CodeEditor';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { AiButton } from '@/features/system/components/AiButton';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { MAX_TASK_ANSWER_LENGTH } from '../constants';
import { useChallengeCode, useSubmitChallenge } from '../hooks';
import { answerEditorMode } from '../utils';
import { ChallengeHeader } from './ChallengeHeader';
import { TaskReviewResult } from './TaskReviewResult';

// Write and submit an answer to a hands-on task; the AI reviews it against the task's requirements (the
// score is set by the server). A failed review keeps the task open and the answer in the editor.
export function ReviewTaskWorkspace({ challenge, editor }) {
  const spec = challenge.challenge;
  const isInProgress = challenge.status === ATTEMPT_STATUS.IN_PROGRESS;
  const [answer, setAnswer] = useChallengeCode(challenge);
  const submitChallenge = useSubmitChallenge();
  const mode = answerEditorMode(spec, editor);
  const isTooLong = answer.length > MAX_TASK_ANSWER_LENGTH;
  const countId = `task-answer-count-${challenge.id}`;

  return (
    <div className="space-y-4">
      <ChallengeHeader challenge={challenge} />
      <div className="space-y-1">
        <CodeEditor
          value={answer}
          onChange={setAnswer}
          mode={mode}
          label={`Answer for ${spec.title}`}
          readOnly={!isInProgress}
        />
        {isInProgress && (
          <CharacterCount id={countId} length={answer.length} maxLength={MAX_TASK_ANSWER_LENGTH} />
        )}
      </div>
      {isInProgress && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="mr-auto text-sm text-muted-foreground">
            The AI checks your answer against the task's requirements and explains each one.
          </span>
          <AiButton
            onClick={() => submitChallenge.mutate({ challengeId: challenge.id, code: answer })}
            disabled={!answer.trim() || isTooLong || submitChallenge.isPending}
          >
            <Send aria-hidden /> Submit for review
          </AiButton>
        </div>
      )}
      {submitChallenge.isPending && <AiWorkingNotice label="Reviewing your answer…" />}
      <ErrorBanner error={submitChallenge.error} title="Couldn't review your answer" />
      {challenge.review && <TaskReviewResult review={challenge.review} spec={spec} mode={mode} />}
    </div>
  );
}
