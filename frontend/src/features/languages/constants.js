export const MODULE_CATEGORY_LABELS = {
  foundations: 'Foundations',
  'language-core': 'Language core',
  internals: 'Internals',
  advanced: 'Advanced',
  'async-concurrency': 'Async & concurrency',
  oop: 'Object-oriented programming',
  dsa: 'Data structures & algorithms',
  ecosystem: 'Ecosystem',
  frameworks: 'Frameworks',
  production: 'Production',
  'interview-prep': 'Interview prep',
};

// Category filters of the curriculum tree (sidebar); also the sections of the overview's module grid.
// `label` is the short chip text; `title` spells it out (tooltip and section headings).
export const ROADMAP_FILTERS = [
  { id: 'all', label: 'All', title: 'All modules', categories: null },
  {
    id: 'core',
    label: 'Core',
    title: 'Core language',
    categories: ['foundations', 'language-core', 'internals', 'advanced', 'async-concurrency'],
  },
  { id: 'oop', label: 'Objects', title: 'Object-oriented programming', categories: ['oop'] },
  { id: 'dsa', label: 'Algorithms', title: 'Data structures & algorithms', categories: ['dsa'] },
  {
    id: 'ecosystem',
    label: 'Ecosystem',
    title: 'Ecosystem & frameworks',
    categories: ['ecosystem', 'frameworks'],
  },
  { id: 'production', label: 'Production', title: 'Production', categories: ['production'] },
  { id: 'interview-prep', label: 'Interview prep', title: 'Interview prep', categories: ['interview-prep'] },
];

export const ALL_FILTER_ID = ROADMAP_FILTERS[0].id;

// localStorage key of the desktop sidebar's open/closed state.
export const SIDEBAR_OPEN_STORAGE_KEY = 'track-sidebar-open';
