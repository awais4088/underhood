import { CodeEditor } from '@/components/common/CodeEditor';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Markdown } from '@/components/common/Markdown';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { useChallengeCode, useSubmitChallenge, useTestRunner } from '../hooks';
import { countPassed, runRequest } from '../utils';
import { ChallengeActions } from './ChallengeActions';
import { ChallengeHeader } from './ChallengeHeader';

// Edit, run and submit one challenge whose tests run in the browser (a function or a SQL query).
// `editor` is the track's editor config; `renderResults(output)` shows a finished run for the format.
export function ChallengeWorkspace({ challenge, editor, renderResults, codeLabel = 'Code' }) {
  const spec = challenge.challenge;
  const isCompleted = challenge.status === ATTEMPT_STATUS.COMPLETED;
  const isInProgress = challenge.status === ATTEMPT_STATUS.IN_PROGRESS;
  const [code, setCode] = useChallengeCode(challenge);
  const testRunner = useTestRunner(editor.runner, challenge.id);
  const submitChallenge = useSubmitChallenge();

  const lastRun = testRunner.run;
  const hasResultsForCurrentCode =
    lastRun.status === 'done' && lastRun.code === code && lastRun.output.results.length > 0;

  function submitResult() {
    submitChallenge.mutate({ challengeId: challenge.id, code, ...countPassed(lastRun.output.results) });
  }

  return (
    <div className="space-y-4">
      <ChallengeHeader challenge={challenge} />
      <CodeEditor
        value={code}
        onChange={setCode}
        mode={editor.mode}
        label={`${codeLabel} for ${spec.title}`}
        readOnly={!isInProgress}
      />
      {testRunner.isAvailable ? (
        <ChallengeActions
          isRunning={lastRun.status === 'running'}
          statusText={lastRun.status === 'running' ? lastRun.statusText : ''}
          canSubmit={isInProgress && hasResultsForCurrentCode}
          isInProgress={isInProgress}
          isSubmitting={submitChallenge.isPending}
          onRun={() => testRunner.runTests({ code, ...runRequest(spec) })}
          onSubmit={submitResult}
        />
      ) : (
        <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
          Running code isn't available for this track yet, so results can't be recorded.
        </p>
      )}
      <ErrorBanner error={submitChallenge.error} title="Couldn't submit the score" />
      {lastRun.status === 'done' && renderResults(lastRun.output)}
      {isCompleted && (spec.solution || spec.solution_explanation) && (
        <div className="space-y-2 border-t pt-4">
          <p className="font-medium">How an ideal solution works</p>
          {spec.solution && (
            <CodeEditor
              value={spec.solution}
              mode={editor.mode}
              label="Reference solution"
              readOnly
              minHeight="0"
            />
          )}
          {spec.solution_explanation && <Markdown>{spec.solution_explanation}</Markdown>}
        </div>
      )}
    </div>
  );
}
