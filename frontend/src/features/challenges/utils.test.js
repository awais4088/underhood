import { describe, expect, it } from 'vitest';
import { PRACTICE_FORMATS } from './constants';
import {
  answerEditorMode,
  challengeFormat,
  countPassed,
  practiceText,
  runRequest,
  topicPracticeFormat,
} from './utils';

describe('practice mode selection', () => {
  it("uses the topic's format, then the track's", () => {
    const track = { practice_format: 'query' };
    expect(topicPracticeFormat({ practice_format: 'review' }, track)).toBe('review');
    expect(topicPracticeFormat({ practice_format: null }, track)).toBe('query');
    expect(topicPracticeFormat({}, undefined)).toBe('function');
  });

  it('treats challenges without a format as function challenges', () => {
    expect(challengeFormat({ challenge: {} })).toBe('function');
    expect(challengeFormat({ challenge: { format: 'review' } })).toBe('review');
  });

  it('has copy for every format, falling back for unknown ones', () => {
    for (const format of Object.values(PRACTICE_FORMATS)) expect(practiceText(format).newButton).toBeTruthy();
    expect(practiceText('future')).toBe(practiceText('function'));
    expect(practiceText('review').newButton).toBe('New task');
  });

  it("highlights a task's answer in its own syntax when the editor knows it", () => {
    const editor = { mode: 'yaml' };
    expect(answerEditorMode({ answer_syntax: 'dockerfile' }, editor)).toBe('dockerfile');
    expect(answerEditorMode({ answer_syntax: 'docker' }, editor)).toBe('docker');
    expect(answerEditorMode({ answer_syntax: 'cobol' }, editor)).toBe('yaml');
    expect(answerEditorMode({ answer_syntax: null }, editor)).toBe('yaml');
  });
});

describe('runs', () => {
  it('sends each runner what its format needs', () => {
    const tests = [{ args: [1], expected: 1 }];
    expect(runRequest({ format: 'function', function_name: 'f', tests })).toEqual({
      functionName: 'f',
      tests,
    });
    expect(runRequest({ function_name: 'f', tests })).toEqual({ functionName: 'f', tests });
    expect(runRequest({ format: 'query', setup_sql: 'CREATE TABLE t();', tests, ordered: true })).toEqual({
      setup: 'CREATE TABLE t();',
      tests,
      ordered: true,
    });
  });

  it('counts passed tests', () => {
    expect(countPassed([{ passed: true }, { passed: false }])).toEqual({ testsPassed: 1, testsTotal: 2 });
  });
});
