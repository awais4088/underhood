import { Award, BookOpen, CheckCircle2, Circle, Lock, MessagesSquare } from 'lucide-react';

// UI names of the score categories (API values: assessments, interviews, coding). One term per concept:
// see the glossary in frontend/README.md.
export const CATEGORY_LABELS = {
  assessments: 'Quizzes',
  interviews: 'Interviews',
  coding: 'Coding',
};

// Where each category's scores come from, for the score details.
export const CATEGORY_SOURCES = {
  assessments: 'Topic quizzes',
  interviews: 'Mock interviews',
  coding: 'Coding challenges (self-checked in your browser)',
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
  interview_attempted: { tone: 'warning', icon: MessagesSquare },
  interview_ready: { tone: 'success', icon: Award },
  [LOCKED_STATUS]: { tone: 'neutral', icon: Lock },
};
