// Personal learning paths (docs/LEARNING_PATHS.md).

export const PATH_KIND = { PERSONAL: 'personal', FULL: 'full' };

export const PATH_NOT_BUILT = 'path_not_built';
export const NOT_IN_PATH = 'not_in_path';

// What opening a track waits for (learningPathState in utils.js).
export const PATH_STATE = {
  LOADING: 'loading', // checking whether the learner has a path
  BUILDING: 'building', // no path yet: the AI is building it
  BUILD_FAILED: 'build_failed',
  READY: 'ready', // show the track (personal path, full track, or the check failed)
};

// Shown one after another while a path is built (10 to 30 seconds). No percentages: we can't know them.
export const BUILDING_PATH_MESSAGES = [
  'Reading what you told us',
  'Picking the topics you need',
  'Ordering them so each builds on the last',
  'Grouping them into stages',
  'Writing down why each one is there',
];

export const BUILDING_PATH_MESSAGE_MS = 3200;

// The words for a group of topics: a personal path groups them in stages, the full track in modules.
export const UNIT_LABELS = {
  stage: { singular: 'Stage', plural: 'Stages', lower: 'stage', lowerPlural: 'stages' },
  module: { singular: 'Module', plural: 'Modules', lower: 'module', lowerPlural: 'modules' },
};

export const PATH_CHANGES_NOTE =
  "Picked for your learning profile. Changing your profile rebuilds paths of tracks you haven't started; this one keeps its path once you start.";
