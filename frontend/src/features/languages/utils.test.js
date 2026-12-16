import { describe, expect, it } from 'vitest';
import { ROADMAP_FILTERS } from './constants';
import {
  filterCurriculum,
  findTopicModule,
  groupModulesBySection,
  moduleCategoryLabel,
  moduleEntryTopic,
  moduleUnlockHint,
} from './utils';

const topic = (id, title, { unlocked = false, passed = false } = {}) => ({
  topic_id: id,
  title,
  unlocked,
  assessment_passed: passed,
});

const modules = [
  {
    id: 'basics',
    category: 'foundations',
    topics: [
      topic('vars', 'Variables', { unlocked: true, passed: true }),
      topic('loops', 'Loops', { unlocked: true }),
    ],
  },
  { id: 'classes', category: 'oop', topics: [topic('cls', 'Classes and objects')] },
  { id: 'arrays', category: 'dsa', topics: [topic('arr', 'Arrays and loops')] },
  { id: 'misc', category: 'brand-new', topics: [topic('x', 'Something')] },
];
const byId = (id) => ROADMAP_FILTERS.find((filter) => filter.id === id);

describe('filterCurriculum', () => {
  it('keeps every module with its position for "All" and no search', () => {
    const result = filterCurriculum(modules, byId('all'));
    expect(result.map((entry) => [entry.module.id, entry.position])).toEqual([
      ['basics', 1],
      ['classes', 2],
      ['arrays', 3],
      ['misc', 4],
    ]);
  });

  it('filters by category group, keeping the original positions', () => {
    const result = filterCurriculum(modules, byId('dsa'));
    expect(result.map((entry) => [entry.module.id, entry.position])).toEqual([['arrays', 3]]);
  });

  it('searches topic titles case-insensitively and drops modules without matches', () => {
    const result = filterCurriculum(modules, byId('all'), '  LOOP ');
    expect(result.map((entry) => entry.module.id)).toEqual(['basics', 'arrays']);
    expect(result[0].topics.map((entry) => entry.topic_id)).toEqual(['loops']);
  });
});

describe('groupModulesBySection', () => {
  it('groups modules like the filters, with unknown categories in "Other"', () => {
    const groups = groupModulesBySection(modules, ROADMAP_FILTERS);
    expect(groups.map((group) => [group.label, group.modules.map((entry) => entry.position)])).toEqual([
      ['Core', [1]],
      ['Objects', [2]],
      ['Algorithms', [3]],
      ['Other', [4]],
    ]);
  });
});

describe('module helpers', () => {
  it('enters a module at its first open, unpassed topic', () => {
    expect(moduleEntryTopic(modules[0]).topic_id).toBe('loops');
    expect(moduleEntryTopic(modules[1]).topic_id).toBe('cls');
    expect(moduleEntryTopic({ topics: [] })).toBeNull();
  });

  it('finds the module of a topic', () => {
    expect(findTopicModule(modules, 'arr')).toEqual({ module: modules[2], position: 3 });
    expect(findTopicModule(modules, 'nope')).toBeNull();
  });

  it('says what unlocks a module', () => {
    const prerequisites = [{ title: 'Basics' }, { title: 'Functions' }];
    expect(moduleUnlockHint({ prerequisites })).toBe(
      'Quizzes unlock when you complete “Basics” and “Functions”.',
    );
    expect(moduleUnlockHint({ prerequisites: [] })).toBe(
      'Quizzes unlock when you complete the modules before this one.',
    );
  });

  it('labels unknown categories readably', () => {
    expect(moduleCategoryLabel('brand-new')).toBe('Brand New');
  });
});
