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
  // Skill tracks
  networking: 'Networking',
  'version-control': 'Version control',
  containers: 'Containers',
  'ci-cd': 'CI/CD',
  cloud: 'Cloud',
  sql: 'SQL',
  'data-modeling': 'Data modeling',
  nosql: 'NoSQL',
  caching: 'Caching',
  scaling: 'Scaling',
  'system-design': 'System design',
};

// Group headings for tracks (API `kind`), in display order: track lists and switchers group by them.
// Unknown kinds get their own group after these, named after the kind.
export const TRACK_KIND_LABELS = {
  language: 'Languages',
  skill: 'Skills',
};

// Category filters of the curriculum tree (sidebar), also the sections of the overview's module grid. They
// are derived from the categories a track uses (`categoryFilters` in utils.js): categories listed here
// share one filter; any other category gets its own, named after the category. `label` is the short chip
// text; `title` spells it out (tooltip and section headings).
export const ALL_FILTER = { id: 'all', label: 'All', title: 'All modules', categories: null };

const CORE_FILTER = { id: 'core', label: 'Core', title: 'Core concepts' };
const ECOSYSTEM_FILTER = { id: 'ecosystem', label: 'Ecosystem', title: 'Ecosystem & frameworks' };

export const CATEGORY_FILTER_GROUPS = {
  foundations: CORE_FILTER,
  'language-core': CORE_FILTER,
  internals: CORE_FILTER,
  advanced: CORE_FILTER,
  'async-concurrency': CORE_FILTER,
  oop: { id: 'oop', label: 'Objects', title: 'Object-oriented programming' },
  dsa: { id: 'dsa', label: 'Algorithms', title: 'Data structures & algorithms' },
  ecosystem: ECOSYSTEM_FILTER,
  frameworks: ECOSYSTEM_FILTER,
};

export const ALL_FILTER_ID = ALL_FILTER.id;

// localStorage key of the desktop sidebar's open/closed state.
export const SIDEBAR_OPEN_STORAGE_KEY = 'track-sidebar-open';

// How "Continue where you left off" on Home names a track page (parseTrackPath); topics show their title.
export const TRACK_PAGE_LABELS = {
  overview: 'Track overview',
  topic: 'Topic',
  quiz: 'Quiz',
  interviews: 'Interviews',
  interview: 'Interview',
  progress: 'Progress',
};

// "Up next" on Home's resume card, by the topic path's primary action (topicNextStep in topics/utils.js).
export const NEXT_STEP_LABELS = {
  read: 'Read the lesson',
  go_to_blocker: 'Unlock it first',
  start_quiz: 'Take the quiz',
  continue_quiz: 'Finish the quiz',
  retake_quiz: 'Retake the quiz',
  start_interview: 'Start an interview',
  interview_again: 'Interview again',
  next_topic: 'Go to the next topic',
};
