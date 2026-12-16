export const LEARNING_STATUS_LABELS = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

export const MODULE_CATEGORY_LABELS = {
  foundations: 'Foundations',
  'language-core': 'Language core',
  internals: 'Internals',
  advanced: 'Advanced',
  'async-concurrency': 'Async & concurrency',
  oop: 'OOP',
  dsa: 'Data structures & algorithms',
  ecosystem: 'Ecosystem',
  frameworks: 'Frameworks',
  production: 'Production',
  'interview-prep': 'Interview prep',
};

// Category filters of the curriculum tree (sidebar); also the sections of the overview's module grid.
export const ROADMAP_FILTERS = [
  { id: 'all', label: 'All', categories: null },
  {
    id: 'core',
    label: 'Core',
    categories: ['foundations', 'language-core', 'internals', 'advanced', 'async-concurrency'],
  },
  { id: 'oop', label: 'OOP', categories: ['oop'] },
  { id: 'dsa', label: 'DSA', categories: ['dsa'] },
  { id: 'ecosystem', label: 'Ecosystem', categories: ['ecosystem', 'frameworks'] },
  { id: 'production', label: 'Production', categories: ['production'] },
  { id: 'interview-prep', label: 'Interview prep', categories: ['interview-prep'] },
];

export const ALL_FILTER_ID = ROADMAP_FILTERS[0].id;

// localStorage key of the desktop sidebar's open/closed state.
export const SIDEBAR_OPEN_STORAGE_KEY = 'track-sidebar-open';
