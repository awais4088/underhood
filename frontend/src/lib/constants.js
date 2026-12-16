// Values shared by several features.

export const APP_NAME = 'Underhood';

// Status of an attempt: a quiz (assessment), a coding challenge or an interview.
export const ATTEMPT_STATUS = {
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  ABANDONED: 'abandoned',
};

// "Finished", not "Completed": "complete" is reserved for a topic whose quiz was passed (glossary in
// frontend/README.md). An abandoned attempt is shown as "Stopped".
export const ATTEMPT_STATUS_LABELS = {
  in_progress: 'In progress',
  completed: 'Finished',
  abandoned: 'Stopped',
};

// Shown next to the status (tooltip or subtitle).
export const ATTEMPT_STATUS_DESCRIPTIONS = {
  in_progress: 'Not submitted yet.',
  completed: 'Submitted and scored.',
  abandoned: "You left or replaced this attempt, so it doesn't count.",
};
