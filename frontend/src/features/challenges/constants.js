// Practice formats (API `format` of a challenge, `practice_format` of a track or topic). Which one a topic
// gets is decided by the backend from the track's runner and the topic's own setting.
export const PRACTICE_FORMATS = {
  FUNCTION: 'function', // implement a function; tests run in the browser
  QUERY: 'query', // write SQL against a seeded PostgreSQL database in the browser
  REVIEW: 'review', // a hands-on task (config, commands...) that the AI reviews against a rubric
};

// Practice tab copy per format.
export const PRACTICE_TEXT = {
  [PRACTICE_FORMATS.FUNCTION]: {
    emptyTitle: 'Practice with a coding challenge',
    emptyDescription:
      'Optional. You get a small problem on this topic; its tests run in your browser, and the result counts toward your score.',
    newButton: 'New challenge',
    creating: 'Creating a coding challenge…',
    editorLabel: 'Code',
  },
  [PRACTICE_FORMATS.QUERY]: {
    emptyTitle: 'Practice with a SQL challenge',
    emptyDescription:
      'Optional. You get a small database and a question to answer with SQL; it runs on a real PostgreSQL in your browser, and the result counts toward your score.',
    newButton: 'New challenge',
    creating: 'Creating a SQL challenge…',
    editorLabel: 'SQL',
  },
  [PRACTICE_FORMATS.REVIEW]: {
    emptyTitle: 'Practice with a hands-on task',
    emptyDescription:
      'Optional. You get a realistic task (a config file, commands, a policy…). Write your answer and the AI reviews it point by point; the score counts toward your Practice score.',
    newButton: 'New task',
    creating: 'Creating a hands-on task…',
    editorLabel: 'Answer',
  },
};

// Must match the backend limit MAX_TASK_ANSWER_CHARS (answers sent to the AI reviewer).
export const MAX_TASK_ANSWER_LENGTH = 12000;
