import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { isClientError } from '@/lib/apiClient';
import { INTERVIEW_ROLES } from '../constants';
import {
  useAbandonInterview,
  useAnswerInterview,
  useContinueInterview,
  useReadQuestionsAloud,
} from '../hooks';
import { InterviewAnswerBox } from './InterviewAnswerBox';
import { InterviewToolbar } from './InterviewToolbar';
import { InterviewTranscript } from './InterviewTranscript';

// A message the app writes itself (a plain object), shown as is by ErrorBanner.
const NO_REPLY_ERROR = { message: "The interviewer's reply didn't arrive. Try again to get it." };

// An interview in progress: transcript, answer box, retry after AI errors, end without scoring, read
// aloud.
// onResync reloads the interview after a failed action, whose effect on the server is unknown.
export function InterviewConversation({ interview, onResync }) {
  const answerInterview = useAnswerInterview(interview.id);
  const continueInterview = useContinueInterview(interview.id);
  const abandonInterview = useAbandonInterview(interview.id);
  const readAloud = useReadQuestionsAloud(interview.turns);

  const latestQuestion = interview.turns.findLast((turn) => turn.role === INTERVIEW_ROLES.INTERVIEWER);
  const isWorking = answerInterview.isPending || continueInterview.isPending;
  const isWaitingForInterviewer = interview.turns.at(-1)?.role === INTERVIEW_ROLES.CANDIDATE;
  const isFinalAnswer = interview.questions_asked >= interview.max_questions;
  // A rejected request (4xx: invalid answer, conflict) can't be fixed by asking the interviewer to
  // continue; server, AI and network failures can.
  const stepError = answerInterview.error ?? continueInterview.error;
  const canRetryStepError = Boolean(stepError) && !isClientError(stepError);

  function submitAnswer(content, { onSuccess }) {
    continueInterview.reset();
    answerInterview.mutate(content, { onSuccess, onError: onResync });
  }

  function retryNextStep() {
    answerInterview.reset();
    continueInterview.mutate(undefined, { onError: onResync });
  }

  function abandon() {
    abandonInterview.mutate(undefined, { onError: onResync });
  }

  return (
    <div className="space-y-6">
      <InterviewToolbar
        interview={interview}
        readAloud={readAloud}
        abandon={{ onConfirm: abandon, disabled: isWorking, isAbandoning: abandonInterview.isPending }}
      />
      <ErrorBanner title="Couldn't end the interview" error={abandonInterview.error} />

      <InterviewTranscript turns={interview.turns} />
      {/* Announces each new question to screen readers. */}
      <p className="sr-only" aria-live="polite">
        {latestQuestion?.content}
      </p>

      {isWorking && (
        <AiWorkingNotice
          label={isFinalAnswer ? 'Writing your interview report…' : 'The interviewer is reading your answer…'}
          hint={isFinalAnswer ? 'This one takes longest, up to a minute.' : 'Usually 5–30 s.'}
        />
      )}
      {stepError && !isWorking && (
        <ErrorBanner error={stepError} onRetry={canRetryStepError ? retryNextStep : undefined} />
      )}
      {isWaitingForInterviewer && !isWorking && !canRetryStepError && (
        <ErrorBanner title="The interviewer hasn't replied" error={NO_REPLY_ERROR} onRetry={retryNextStep} />
      )}
      {!isWaitingForInterviewer && (
        <InterviewAnswerBox
          onSubmit={submitAnswer}
          isWaiting={isWorking}
          questionKey={interview.turns.length}
        />
      )}
    </div>
  );
}
