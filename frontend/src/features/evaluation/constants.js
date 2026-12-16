import { Award, BookOpen, CheckCircle2, Circle, Lock, MessagesSquare } from 'lucide-react';

// UI names of the score categories (API values: assessments, interviews, coding) in a language track.
// One term per concept: see the glossary in frontend/README.md. Use `categoryLabels(track.kind)`
// (utils.js), which names the coding category "Practice" in skill tracks.
export const CATEGORY_LABELS = {
  assessments: 'Quizzes',
  interviews: 'Interviews',
  coding: 'Coding',
};

// Category names per track kind (API `kind`); unknown kinds use CATEGORY_LABELS.
export const TRACK_KIND_CATEGORY_LABELS = {
  language: CATEGORY_LABELS,
  skill: { ...CATEGORY_LABELS, coding: 'Practice' },
};

// Category names when talking about every track at once (the "How it works" guide).
export const ANY_TRACK_CATEGORY_LABELS = { ...CATEGORY_LABELS, coding: 'Coding or practice' };

// Where each category's scores come from, for the score details. The coding category depends on the
// track's practice format (API `practice_format`): PRACTICE_SOURCES.
export const CATEGORY_SOURCES = {
  assessments: 'Topic quizzes',
  interviews: 'Mock interviews',
};

export const PRACTICE_SOURCES = {
  function: 'Coding challenges on hands-on topics (self-checked in your browser)',
  query: 'Query challenges (self-checked in your browser) and AI-reviewed tasks on hands-on topics',
  review: 'Hands-on tasks, reviewed by the AI',
};

// How practice scores are produced, per practice format, for the score details.
export const PRACTICE_SCORE_NOTES = {
  function:
    'Coding scores are self-checked: your code runs in your browser and the number of passing tests is recorded as reported. Treat them as practice, not proof.',
  query:
    'Query challenges are self-checked: your SQL runs against a real PostgreSQL database in your browser and the number of passing tests is recorded as reported. Tasks without a runner are scored by the AI against a rubric.',
  review:
    'Practice tasks are scored by the AI: it checks your answer against a hidden list of requirements and explains each point.',
};

// A topic whose quiz can't be taken yet. Not a mastery status from the API (`unlocked` is false); its
// lesson can still be read.
export const LOCKED_STATUS = 'locked';

// Topic statuses as the UI names them. API values stay the same (`assessment_passed` is "Complete").
export const MASTERY_STATUS_LABELS = {
  not_started: 'Not started',
  learned: 'Read',
  assessment_passed: 'Complete',
  interview_attempted: 'Interviewed',
  interview_ready: 'Interview-ready',
  [LOCKED_STATUS]: 'Quiz locked',
};

// Plain-language meaning of each status and what to do next, shown in tooltips.
export const MASTERY_STATUS_DESCRIPTIONS = {
  not_started: 'Not started yet. Read the lesson, then take the quiz.',
  learned: 'You marked the lesson as read. Pass the quiz to complete the topic.',
  assessment_passed: 'Complete: you passed the quiz. Try a mock interview on it next.',
  interview_attempted: 'Interviewed, but the latest interview score is below the interview-ready mark.',
  interview_ready: 'Interview-ready: quiz passed and your interview score reached the ready mark.',
  [LOCKED_STATUS]: 'The lesson is open. The quiz unlocks once you complete the topics before it.',
};

// Icon and tone (components/common/tones.js) of each status. Fixed tones that don't depend on the
// track color: the track color is for accents only, never for meaning.
export const MASTERY_STATUS_STYLES = {
  not_started: { tone: 'neutral', icon: Circle },
  learned: { tone: 'neutral', icon: BookOpen },
  assessment_passed: { tone: 'success', icon: CheckCircle2 },
  interview_attempted: { tone: 'caution', icon: MessagesSquare },
  interview_ready: { tone: 'success', icon: Award },
  [LOCKED_STATUS]: { tone: 'neutral', icon: Lock },
};
