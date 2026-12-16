// Pure helpers of the practice tab.
import { isKnownEditorMode } from '@/components/common/editorLanguages';
import { PRACTICE_FORMATS, PRACTICE_TEXT } from './constants';

// The practice format of a topic: the topic's own (API concept `practice_format`, which includes a
// per-topic override), else the track's, else function challenges.
export const topicPracticeFormat = (concept, language) =>
  concept?.practice_format ?? language?.practice_format ?? PRACTICE_FORMATS.FUNCTION;

// The format of a stored challenge; challenges saved before formats existed are function challenges.
export const challengeFormat = (challenge) => challenge.challenge.format ?? PRACTICE_FORMATS.FUNCTION;

// Practice tab copy for a format (unknown formats get the function wording).
export const practiceText = (format) => PRACTICE_TEXT[format] ?? PRACTICE_TEXT[PRACTICE_FORMATS.FUNCTION];

// Editor mode of a hands-on task's answer: the syntax the task asks for (`answer_syntax`, e.g. "yaml") when
// the editor knows it, else the track's editor mode.
export const answerEditorMode = (spec, editor) =>
  spec.answer_syntax && isKnownEditorMode(spec.answer_syntax) ? spec.answer_syntax : editor.mode;

// The fields a runner needs from a challenge (runtimes/registry.js), besides the code.
export function runRequest(spec) {
  if (spec.format === PRACTICE_FORMATS.QUERY) {
    return { setup: spec.setup_sql, tests: spec.tests, ordered: spec.ordered };
  }
  return { functionName: spec.function_name, tests: spec.tests };
}

// Passed and total tests of a finished run, for submitting the score.
export function countPassed(results) {
  return { testsPassed: results.filter((result) => result.passed).length, testsTotal: results.length };
}
