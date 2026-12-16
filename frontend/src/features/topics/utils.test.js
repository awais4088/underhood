import { describe, expect, it } from 'vitest';
import { findUnlockBlocker, plainHeadingText, slugify, splitLessonSections } from './utils';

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
