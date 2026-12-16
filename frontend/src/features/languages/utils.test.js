import { describe, expect, it } from 'vitest';
import {
  categoryFilters,
  groupTracksByKind,
  filterCurriculum,
  findTopicModule,
  groupModulesBySection,
  isEnrolled,
  splitTracksByEnrollment,
  moduleCategoryLabel,
  moduleEntryTopic,
  moduleUnlockHint,
  hasAnyProgress,
  parseTrackPath,
  recommendedFirstTrack,
  summarizeTracks,
  trackMonogram,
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
const byId = (id) => categoryFilters(modules).find((filter) => filter.id === id);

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
    const groups = groupModulesBySection(modules, categoryFilters(modules));
    expect(groups.map((group) => [group.label, group.modules.map((entry) => entry.position)])).toEqual([
      ['Core', [1]],
      ['Objects', [2]],
      ['Algorithms', [3]],
      ['Brand New', [4]],
    ]);
  });
});

describe('categoryFilters', () => {
  it('offers only the categories a track uses, grouped, in learning order', () => {
    const track = [
      { category: 'foundations' },
      { category: 'version-control' },
      { category: 'containers' },
      { category: 'internals' },
      { category: 'interview-prep' },
      { category: 'containers' },
    ];
    expect(categoryFilters(track).map((filter) => [filter.id, filter.label, filter.categories])).toEqual([
      ['all', 'All', null],
      ['core', 'Core', ['foundations', 'internals']],
      ['version-control', 'Version control', ['version-control']],
      ['containers', 'Containers', ['containers']],
      ['interview-prep', 'Interview prep', ['interview-prep']],
    ]);
  });

  it('has a human label for every skill-track category', () => {
    const skillCategories = ['networking', 'ci-cd', 'cloud', 'sql', 'data-modeling', 'nosql', 'caching'];
    expect(skillCategories.map(moduleCategoryLabel)).toEqual([
      'Networking',
      'CI/CD',
      'Cloud',
      'SQL',
      'Data modeling',
      'NoSQL',
      'Caching',
    ]);
    expect(moduleCategoryLabel('system-design')).toBe('System design');
  });
});

describe('groupTracksByKind', () => {
  it('lists languages, then skills, then unknown kinds', () => {
    const tracks = [
      { id: 'a', kind: 'skill' },
      { id: 'b', kind: 'language' },
      { id: 'c', kind: 'hobby' },
      { id: 'd', kind: 'language' },
    ];
    expect(groupTracksByKind(tracks).map((group) => [group.label, group.tracks.map((t) => t.id)])).toEqual([
      ['Languages', ['b', 'd']],
      ['Skills', ['a']],
      ['Hobby', ['c']],
    ]);
    expect(groupTracksByKind([{ id: 'a', kind: 'language' }]).map((group) => group.kind)).toEqual([
      'language',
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
    expect(moduleUnlockHint({ prerequisites })).toBe('Unlocks when you complete “Basics” and “Functions”.');
    expect(moduleUnlockHint({ prerequisites: [] })).toBe(
      'Unlocks when you complete the modules before this one.',
    );
  });

  it('labels unknown categories readably', () => {
    expect(moduleCategoryLabel('brand-new')).toBe('Brand New');
  });
});

describe('parseTrackPath', () => {
  it('names the track page a path points to', () => {
    expect(parseTrackPath('/python')).toEqual({ languageId: 'python', page: 'overview', id: null });
    expect(parseTrackPath('/python/topics/gil?tab=quiz')).toEqual({
      languageId: 'python',
      page: 'topic',
      id: 'gil',
    });
    expect(parseTrackPath('/python/interviews')).toMatchObject({ page: 'interviews' });
    expect(parseTrackPath('/python/interviews/3')).toMatchObject({ page: 'interview', id: '3' });
    expect(parseTrackPath('/python/assessments/9')).toMatchObject({ page: 'quiz' });
    expect(parseTrackPath('/python/unknown')).toBeNull();
    expect(parseTrackPath('/')).toBeNull();
    expect(parseTrackPath(null)).toBeNull();
  });
});

describe('Home summary', () => {
  const track = (id, kind, completed, learned, nextTopic = { topic_id: 't' }) => ({
    id,
    kind,
    completed_topics: completed,
    learned_topics: learned,
    next_topic: nextTopic,
  });

  it('counts only real progress', () => {
    const tracks = [track('db', 'skill', 2, 3), track('py', 'language', 0, 1), track('js', 'language', 0, 0)];
    expect(summarizeTracks(tracks)).toEqual({ tracksStarted: 2, topicsCompleted: 2, topicsRead: 4 });
    expect(hasAnyProgress(tracks)).toBe(true);
    expect(hasAnyProgress([track('js', 'language', 0, 0)])).toBe(false);
  });

  it('recommends the first language track with a first topic', () => {
    const tracks = [
      track('db', 'skill', 0, 0),
      track('js', 'language', 0, 0, null),
      track('py', 'language', 0, 0),
    ];
    expect(recommendedFirstTrack(tracks).id).toBe('py');
    expect(recommendedFirstTrack([])).toBeNull();
  });

  it('makes a two-letter badge for any track name', () => {
    expect(trackMonogram('Python')).toBe('Py');
    expect(trackMonogram('JavaScript')).toBe('JS');
    expect(trackMonogram('DevOps')).toBe('DO');
    expect(trackMonogram('Go')).toBe('Go');
    expect(trackMonogram('Data Science')).toBe('DS');
    expect(trackMonogram('')).toBe('?');
  });
});

describe('enrollment', () => {
  const tracks = [{ id: 'javascript', enrolled: true }, { id: 'python', enrolled: false }, { id: 'devops' }];

  it('shows learners their chosen tracks and offers the rest', () => {
    const { enrolled, others } = splitTracksByEnrollment(tracks, { is_internal: false });
    expect(enrolled.map((track) => track.id)).toEqual(['javascript', 'devops']);
    expect(others.map((track) => track.id)).toEqual(['python']);
  });

  it('gives internal users every track', () => {
    expect(isEnrolled({ enrolled: false }, { is_internal: true })).toBe(true);
    expect(splitTracksByEnrollment(tracks, { is_internal: true }).others).toEqual([]);
    expect(splitTracksByEnrollment(undefined, null)).toEqual({ enrolled: undefined, others: [] });
  });
});

describe('stages of a personal path', () => {
  it('have no categories, so there are no filters and nothing breaks', () => {
    const stages = [{ id: 'stage-1', title: 'Core', topics: [] }];
    expect(categoryFilters(stages).map((filter) => filter.id)).toEqual(['all']);
    expect(moduleUnlockHint({}, 'stage')).toBe('Unlocks when you complete the stages before this one.');
  });
});
