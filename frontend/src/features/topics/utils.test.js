import { describe, expect, it } from 'vitest';
import {
  findUnlockBlocker,
  plainHeadingText,
  slugify,
  splitLessonSections,
  topicNextStep,
  unlockMessage,
} from './utils';

describe('splitLessonSections', () => {
  it('keeps the text before the first ## as an introduction', () => {
    const sections = splitLessonSections('Why it matters.\n\n---\n\n## One\nA\n\n## Two\nB\n');
    expect(sections).toEqual([
      { id: 'introduction', title: 'Introduction', content: 'Why it matters.' },
      { id: 'one', title: 'One', content: '## One\nA' },
      { id: 'two', title: 'Two', content: '## Two\nB' },
    ]);
  });

  it('starts with the first heading when there is no introduction', () => {
    const sections = splitLessonSections('## Only\ntext');
    expect(sections.map((section) => section.title)).toEqual(['Only']);
  });

  it('keeps ### headings inside their section', () => {
    const sections = splitLessonSections('## A\n### A.1\nx\n## B\ny');
    expect(sections[0].content).toBe('## A\n### A.1\nx');
  });

  it('ignores ## lines inside code fences', () => {
    const markdown = '## Code\n```python\n## not a heading\nprint(1)\n```\n## Next\nz';
    const sections = splitLessonSections(markdown);
    expect(sections.map((section) => section.title)).toEqual(['Code', 'Next']);
    expect(sections[0].content).toContain('## not a heading');
  });

  it('returns one section for a lesson without ## headings', () => {
    expect(splitLessonSections('# Title\nBody')).toEqual([
      { id: 'introduction', title: 'Introduction', content: '# Title\nBody' },
    ]);
  });

  it('returns no sections for empty content', () => {
    expect(splitLessonSections('')).toEqual([]);
    expect(splitLessonSections(undefined)).toEqual([]);
  });

  it('strips formatting from titles and makes ids unique', () => {
    const sections = splitLessonSections('## Why **ECMAScript**?\na\n## Why **ECMAScript**?\nb');
    expect(sections.map((section) => section.title)).toEqual(['Why ECMAScript?', 'Why ECMAScript?']);
    expect(sections.map((section) => section.id)).toEqual(['why-ecmascript', 'why-ecmascript-2']);
  });
});

describe('heading helpers', () => {
  it('removes Markdown formatting', () => {
    expect(plainHeadingText('Use `let` and [MDN](https://x.y) _now_')).toBe('Use let and MDN now');
  });

  it('slugifies headings, keeping non-Latin letters', () => {
    expect(slugify('2. Naming → History')).toBe('2-naming-history');
    expect(slugify('Ünïcode')).toBe('unicode');
    expect(slugify('→')).toBe('section');
  });
});

const topic = (id, { unlocked = false, passed = false } = {}) => ({
  topic_id: id,
  title: id.toUpperCase(),
  unlocked,
  assessment_passed: passed,
});
const module = (id, topics, { unlocked = false, prerequisites = [] } = {}) => ({
  id,
  title: id,
  unlocked,
  topics,
  prerequisites: prerequisites.map((prerequisite) => ({ id: prerequisite, title: prerequisite })),
});

describe('findUnlockBlocker', () => {
  const modules = [
    module(
      'basics',
      [topic('b1', { unlocked: true, passed: true }), topic('b2', { unlocked: true }), topic('b3')],
      {
        unlocked: true,
      },
    ),
    module('functions', [topic('f1'), topic('f2')], { prerequisites: ['basics'] }),
    module('done', [topic('d1', { unlocked: true, passed: true })], { unlocked: true }),
    module('dsa', [topic('s1'), topic('s2')], { prerequisites: ['done', 'functions'] }),
  ];

  it('returns null for an unlocked or unknown topic', () => {
    expect(findUnlockBlocker(modules, 'b2')).toBeNull();
    expect(findUnlockBlocker(modules, 'nope')).toBeNull();
  });

  it('points to the earliest unpassed topic before it in an open module', () => {
    const blocker = findUnlockBlocker(modules, 'b3');
    expect(blocker.reason).toBe('topic');
    expect(blocker.topic.topic_id).toBe('b2');
  });

  it('points to the first unpassed topic of an incomplete, open prerequisite module', () => {
    const blocker = findUnlockBlocker(modules, 'f2');
    expect(blocker.reason).toBe('module');
    expect(blocker.missingModules.map((missing) => missing.id)).toEqual(['basics']);
    expect(blocker.topic.topic_id).toBe('b2');
  });

  it('skips complete prerequisites and follows locked ones back to an open module', () => {
    const blocker = findUnlockBlocker(modules, 's1');
    expect(blocker.missingModules.map((missing) => missing.id)).toEqual(['functions']);
    expect(blocker.topic.topic_id).toBe('b2');
    expect(blocker.module.id).toBe('basics');
  });

  it('does not loop on circular prerequisites', () => {
    const circular = [
      module('a', [topic('a1')], { prerequisites: ['b'] }),
      module('b', [topic('b1')], { prerequisites: ['a'] }),
    ];
    expect(findUnlockBlocker(circular, 'a1')).toMatchObject({ reason: 'module', topic: null });
  });
});

describe('unlockMessage', () => {
  const modules = [
    module('basics', [topic('b1', { unlocked: true }), topic('b2')], { unlocked: true }),
    module('more', [topic('m1')], { unlocked: true }),
    module('dsa', [topic('s1')], { prerequisites: ['basics', 'more'] }),
  ];

  it('names the earlier topic to complete in the same module', () => {
    expect(unlockMessage(findUnlockBlocker(modules, 'b2'))).toEqual({
      text: 'Complete “B1” to unlock it.',
      detail: null,
    });
  });

  it('names the topic to complete and the modules the topic waits for', () => {
    expect(unlockMessage(findUnlockBlocker(modules, 's1'))).toEqual({
      text: 'Complete “B1” to unlock it.',
      detail: 'Its module opens once the modules “basics” and “more” are complete.',
    });
    const oneModule = [modules[0], module('dsa', [topic('s1')], { prerequisites: ['basics'] })];
    expect(unlockMessage(findUnlockBlocker(oneModule, 's1')).detail).toBe(
      'Its module opens once the module “basics” is complete.',
    );
  });

  it('falls back to plain words without a blocker topic', () => {
    expect(unlockMessage(null)).toEqual({
      text: 'Complete the topics before this one to unlock it.',
      detail: null,
    });
  });
});

const concept = (overrides = {}) => ({
  unlocked: true,
  learned: false,
  assessment_passed: false,
  status: 'not_started',
  assessment: { attempts: 0 },
  ...overrides,
});
const attempt = (status, id = 1) => ({ id, status });

describe('topicNextStep', () => {
  it('locks every step of a locked topic, even one read before, and points to the blocker', () => {
    const locked = topicNextStep(concept({ unlocked: false }));
    expect(locked).toMatchObject({ state: 'locked', action: 'go_to_blocker' });
    expect(locked.steps).toEqual({
      read: 'locked',
      quiz: 'locked',
      practice: 'locked',
      interview: 'locked',
    });
    const readBefore = topicNextStep(concept({ unlocked: false, learned: true, status: 'learned' }));
    expect(readBefore).toMatchObject({ state: 'locked', action: 'go_to_blocker' });
    expect(readBefore.steps.read).toBe('locked');
  });

  it('starts with reading, then the quiz', () => {
    expect(topicNextStep(concept())).toMatchObject({ state: 'not_started', action: 'read' });
    const learned = topicNextStep(concept({ learned: true, status: 'learned' }));
    expect(learned).toMatchObject({ state: 'ready_for_quiz', action: 'start_quiz' });
    expect(learned.steps).toEqual({
      read: 'done',
      quiz: 'current',
      practice: 'optional',
      interview: 'locked',
    });
  });

  it('leaves out the practice step for a conceptual topic', () => {
    const conceptual = topicNextStep(concept({ hands_on: false, learned: true, status: 'learned' }));
    expect(conceptual.steps).toEqual({ read: 'done', quiz: 'current', interview: 'locked' });
    const locked = topicNextStep(concept({ hands_on: false, unlocked: false }));
    expect(locked.steps).toEqual({ read: 'locked', quiz: 'locked', interview: 'locked' });
    const passed = topicNextStep(
      concept({ hands_on: false, assessment_passed: true, status: 'assessment_passed' }),
    );
    expect(passed).toMatchObject({ state: 'complete', action: 'start_interview' });
    expect(Object.keys(passed.steps)).toEqual(['read', 'quiz', 'interview']);
    expect(topicNextStep(concept({ hands_on: true })).steps.practice).toBe('optional');
  });

  it('continues an unfinished quiz instead of starting a new one', () => {
    const step = topicNextStep(concept({ learned: true }), [
      attempt('in_progress', 7),
      attempt('completed', 3),
    ]);
    expect(step).toMatchObject({ state: 'quiz_in_progress', action: 'continue_quiz' });
    expect(step.inProgressAttempt.id).toBe(7);
    expect(step.lastAttempt.id).toBe(3);
  });

  it('offers a retake after a failed quiz, even without reading', () => {
    const step = topicNextStep(concept({ assessment: { attempts: 1 } }), [attempt('completed', 4)]);
    expect(step).toMatchObject({ state: 'quiz_failed', action: 'retake_quiz' });
    expect(step.lastAttempt.id).toBe(4);
  });

  it('moves on to interviews once the quiz is passed', () => {
    const passed = { assessment_passed: true, learned: true };
    expect(topicNextStep(concept({ ...passed, status: 'assessment_passed' }))).toMatchObject({
      state: 'complete',
      action: 'start_interview',
      steps: { quiz: 'done', interview: 'current' },
    });
    expect(topicNextStep(concept({ ...passed, status: 'interview_attempted' }))).toMatchObject({
      state: 'interviewed',
      action: 'interview_again',
    });
    const next = { topic_id: 'next' };
    expect(
      topicNextStep(concept({ ...passed, status: 'interview_ready' }), [], { nextTopic: next }),
    ).toMatchObject({
      state: 'interview_ready',
      action: 'next_topic',
      steps: { interview: 'done' },
    });
    expect(topicNextStep(concept({ ...passed, status: 'interview_ready' })).action).toBe('interview_again');
  });
});
