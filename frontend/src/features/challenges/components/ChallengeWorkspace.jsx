import { AttemptStatusBadge } from '@/components/common/AttemptStatusBadge';
import { CodeEditor } from '@/components/common/CodeEditor';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Markdown } from '@/components/common/Markdown';
import { ScoreBadge } from '@/components/common/ScoreBadge';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { useChallengeCode, useSubmitChallenge, useTestRunner } from '../hooks';
import { ChallengeActions } from './ChallengeActions';
import { ChallengeHints } from './ChallengeHints';
import { TestResults } from './TestResults';

// Edit, run and submit one coding challenge. `editor` is the language's editor config.
export function ChallengeWorkspace({ challenge, editor }) {
  const spec = challenge.challenge;
  const isCompleted = challenge.status === ATTEMPT_STATUS.COMPLETED;
  const isInProgress = challenge.status === ATTEMPT_STATUS.IN_PROGRESS;
  const [code, setCode] = useChallengeCode(challenge);
  const testRunner = useTestRunner(editor.runner, challenge.id);
  const submitChallenge = useSubmitChallenge();

  const lastRun = testRunner.run;
  const hasResultsForCurrentCode =
    lastRun.status === 'done' && lastRun.code === code && lastRun.output.results.length > 0;

  function runTests() {
    testRunner.runTests({ code, functionName: spec.function_name, tests: spec.tests });
  }

  function submitResult() {
    const results = lastRun.output.results;
    submitChallenge.mutate({
      challengeId: challenge.id,
      code,
      testsPassed: results.filter((result) => result.passed).length,
      testsTotal: results.length,
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">{spec.title}</h3>
        {isCompleted ? (
          <ScoreBadge label="Score" score={challenge.score} />
        ) : (
          <AttemptStatusBadge status={challenge.status} />
        )}
      </div>
      <Markdown>{spec.description}</Markdown>
      <ChallengeHints hints={spec.hints} />
      <CodeEditor
        value={code}
        onChange={setCode}
        mode={editor.mode}
        label={`Code for ${spec.title}`}
        readOnly={!isInProgress}
      />
      {testRunner.isAvailable ? (
        <ChallengeActions
          isRunning={lastRun.status === 'running'}
          statusText={lastRun.status === 'running' ? lastRun.statusText : ''}
          canSubmit={isInProgress && hasResultsForCurrentCode}
          isInProgress={isInProgress}
          isSubmitting={submitChallenge.isPending}
          onRun={runTests}
          onSubmit={submitResult}
        />
      ) : (
        <p className="rounded-md border border-dashed p-3 text-sm text-muted-foreground">
          Code execution isn't available for this language yet, so results can't be recorded.
        </p>
      )}
      <ErrorBanner error={submitChallenge.error} title="Couldn't submit the score" />
      {lastRun.status === 'done' && <TestResults output={lastRun.output} tests={spec.tests} />}
      {isCompleted && spec.solution_explanation && (
        <div className="space-y-1 border-t pt-4">
          <p className="font-medium">How an ideal solution works</p>
          <Markdown>{spec.solution_explanation}</Markdown>
        </div>
      )}
    </div>
  );
}
