import { Award, BookOpen, CheckCircle2, Circle, Lock, MessagesSquare } from 'lucide-react';

export const CATEGORY_LABELS = {
  assessments: 'Topic assessments',
  interviews: 'Concept interviews',
  coding: 'Coding performance',
};

export const MASTERY_STATUS_LABELS = {
  not_started: 'Not started',
  learned: 'Learned',
  assessment_passed: 'Assessment passed',
  interview_attempted: 'Interview attempted',
  interview_ready: 'Interview ready',
};

// A topic that can't be opened yet. Not a mastery status from the API (`unlocked` is false).
export const LOCKED_STATUS = 'locked';

// Plain-language meaning of each status and what to do next, shown in tooltips.
export const MASTERY_STATUS_DESCRIPTIONS = {
  not_started: 'Not started yet. Open the lesson to begin.',
  learned: 'Lesson marked as learned. Pass the assessment to complete the topic.',
  assessment_passed: 'Assessment passed. Try a mock interview on it next.',
  interview_attempted: 'Interviewed, but not interview ready yet. Practice and try again.',
  interview_ready: 'Interview ready: your interview score reached the ready mark.',
  [LOCKED_STATUS]: 'Locked. Pass the assessments of the topics before it to open it.',
};

// Icon and tone (components/common/tones.js) of each status.
export const MASTERY_STATUS_STYLES = {
  not_started: { tone: 'neutral', icon: Circle },
  learned: { tone: 'info', icon: BookOpen },
  assessment_passed: { tone: 'info', icon: CheckCircle2 },
  interview_attempted: { tone: 'warning', icon: MessagesSquare },
  interview_ready: { tone: 'success', icon: Award },
  [LOCKED_STATUS]: { tone: 'neutral', icon: Lock },
};
