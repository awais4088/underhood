// The learning profile (docs/AUTH.md, docs/LEARNING_PATHS.md): told in the learner's own words in the
// onboarding chat, editable in Settings. Their words (`about`), experience, goal and focus go to the AI so
// it explains at the right level and picks their learning path; `heard_from` is only for us and is never
// mentioned as going to the AI.

// The learner's own words: the first chat message must have at least ABOUT_MIN_LENGTH characters, and
// every message at most ABOUT_MAX_LENGTH.
export const ABOUT_MIN_LENGTH = 20;
export const ABOUT_MAX_LENGTH = 600;
export const HEARD_FROM_OTHER_MAX_LENGTH = 80;
export const HEARD_FROM_OTHER = 'other';

export const PROFILE_REASSURANCE =
  'This helps the AI explain things at the right level. You can change it anytime.';

export const PROFILE_CHANGES_NOTE =
  "Changes apply to tracks you haven't started yet: their learning paths are rebuilt for you. Tracks you've started keep their path, and lessons, quizzes and interviews you've started stay as they are.";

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

// The questions the choice cards ask (the fallback when the AI can't read the chat), and the chips of
// "Here's what I understood" and Settings: everything but `heard_from`.
export const PROFILE_CHOICE_QUESTIONS = PROFILE_QUESTIONS.filter(
  (question) => question.field !== 'heard_from',
);
export const HEARD_FROM_QUESTION = PROFILE_QUESTIONS.find((question) => question.field === 'heard_from');

// Chip names on the summary card and in Settings, in this order.
export const PROFILE_CHIP_LABELS = { experience: 'Level', goal: 'Goal', focus: 'Focus' };
export const PROFILE_CHIP_FIELDS = Object.keys(PROFILE_CHIP_LABELS);

export const EMPTY_PROFILE = {
  goal: null,
  experience: null,
  focus: null,
  heard_from: null,
  heard_from_other: '',
  about: '',
  summary: '',
  tracks: [],
  requested_unavailable: [],
};

export const ABOUT_FIELD = {
  label: 'In your own words',
  emptyLabel: 'Tell us about yourself',
  description: 'What you do, your experience so far and what you want from Underhood.',
  placeholder: 'e.g. Backend dev with 2 years in Python, preparing for interviews.',
};

// The onboarding chat.
export const CHAT_GREETING = (firstName) => [
  firstName ? `Hi ${firstName}, welcome to Underhood!` : 'Hi, welcome to Underhood!',
  "Tell me about yourself in your own words: what you do, your experience so far, and what you want from Underhood. I'll use it to build your learning path.",
];

// Example chips under the chat box: a click puts the text in the box, to edit or send.
export const CHAT_EXAMPLES = [
  'Final-year CS student looking for a frontend internship',
  'Backend dev with 2 years in Python, preparing for interviews',
  'Switching careers from teaching, total beginner',
  'Data analyst who wants to get solid at SQL and databases',
];

export const CHAT_PLACEHOLDER = {
  first: 'Describe yourself in a sentence or two…',
  reply: 'Type your answer…',
};

export const HEARD_FROM_PROMPT = 'Last thing, just for us: how did you hear about Underhood?';

// When the AI can't read the chat (not set up, busy, offline), the choice cards take over.
export const CHAT_FALLBACK_MESSAGE =
  "I can't read your message right now, so let's do this with a few quick choices instead. It takes a minute.";

// The steps of "Building your profile" after "Looks right".
export const BUILDING_PROFILE_STEPS = {
  level: 'Your level',
  goal: 'Your goal',
  tracks: 'Your tracks',
  path: 'Your first learning path',
};
