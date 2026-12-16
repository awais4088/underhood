import { PRACTICE_FORMATS } from '../constants';
import { challengeFormat, practiceText } from '../utils';
import { ChallengeWorkspace } from './ChallengeWorkspace';
import { QueryTestResults } from './QueryTestResults';
import { ReviewTaskWorkspace } from './ReviewTaskWorkspace';
import { TestResults } from './TestResults';

// The workspace for a practice exercise, chosen by its format: tests run in the browser (a function or
// a SQL query), or an answer the AI reviews.
export function PracticeWorkspace({ challenge, editor }) {
  const format = challengeFormat(challenge);
  if (format === PRACTICE_FORMATS.REVIEW)
    return <ReviewTaskWorkspace challenge={challenge} editor={editor} />;
  const renderResults =
    format === PRACTICE_FORMATS.QUERY
      ? (output) => <QueryTestResults output={output} />
      : (output) => <TestResults output={output} tests={challenge.challenge.tests} />;
  return (
    <ChallengeWorkspace
      challenge={challenge}
      editor={editor}
      renderResults={renderResults}
      codeLabel={practiceText(format).editorLabel}
    />
  );
}
