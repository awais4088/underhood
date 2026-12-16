// The learning profile (docs/AUTH.md): asked once after sign-up, editable in Settings. The goal,
// experience, focus and note are given to the AI so it explains at the right level; `heard_from` is only
// for us and is never mentioned as going to the AI.

export const NOTES_MAX_LENGTH = 300;
export const HEARD_FROM_OTHER_MAX_LENGTH = 80;
export const HEARD_FROM_OTHER = 'other';

export const PROFILE_REASSURANCE =
  'This helps the AI explain things at the right level. You can change it anytime.';

export const PROFILE_CHANGES_NOTE =
  "Changes apply to topics you haven't started yet. Lessons you've opened and quizzes, practice and interviews you've started stay as they are.";

// One entry per question, in the order onboarding asks them. `options` map API ids to labels.
export const PROFILE_QUESTIONS = [
  {
    field: 'goal',
    title: 'What brings you to Underhood?',
    shortTitle: 'Goal',
    options: [
      { id: 'interview_prep', label: 'Preparing for interviews' },
      { id: 'learn_fundamentals', label: 'Learning the fundamentals properly' },
      { id: 'upskill_at_work', label: 'Getting better at my job' },
      { id: 'career_switch', label: 'Switching into software' },
      { id: 'curiosity', label: 'Just curious' },
    ],
  },
  {
    field: 'experience',
    title: 'Your experience',
    shortTitle: 'Experience',
    options: [
      { id: 'student', label: 'Student' },
      { id: 'fresher', label: 'Fresher (0 to 1 years)' },
      { id: 'junior', label: 'Junior (1 to 3 years)' },
      { id: 'mid', label: 'Mid-level (3 to 5 years)' },
      { id: 'senior', label: 'Senior (5+ years)' },
    ],
  },
  {
    field: 'focus',
    title: 'What are you aiming for?',
    shortTitle: 'Focus',
    options: [
      { id: 'frontend', label: 'Frontend' },
      { id: 'backend', label: 'Backend' },
      { id: 'fullstack', label: 'Full-stack' },
      { id: 'devops', label: 'DevOps / cloud' },
      { id: 'data', label: 'Data' },
      { id: 'mobile', label: 'Mobile' },
      { id: 'not_sure', label: 'Not sure yet' },
    ],
  },
  {
    field: 'heard_from',
    title: 'How did you hear about us?',
    shortTitle: 'How you found us',
    // Not given to the AI, so this step doesn't show PROFILE_REASSURANCE.
    description: 'Just for us, so we know what is working. Last question.',
    options: [
      { id: 'search', label: 'Search engine' },
      { id: 'friend_or_colleague', label: 'A friend or colleague' },
      { id: 'social_media', label: 'Social media' },
      { id: 'youtube', label: 'YouTube' },
      { id: 'community', label: 'A community or forum' },
      { id: HEARD_FROM_OTHER, label: 'Somewhere else' },
    ],
  },
];

export const NOTES_FIELD = {
  label: 'Anything the AI should know about you?',
  hint: 'Optional',
  placeholder: 'e.g. English is my second language, keep it simple.',
};

export const EMPTY_PROFILE = {
  goal: null,
  experience: null,
  focus: null,
  heard_from: null,
  heard_from_other: '',
  notes: '',
};
