export const MENTOR_ROLES = {
  USER: 'user',
  ASSISTANT: 'assistant',
};

export const NO_COMPARISON = 'none';

// Only tracks of this kind (API `kind`) can be compared, with each other.
export const COMPARABLE_TRACK_KIND = 'language';

// Must match the backend limit in MentorMessage.content.
export const MAX_MESSAGE_LENGTH = 1000; // matches MAX_MENTOR_QUESTION_CHARS in backend/app/core/limits.py
// Only the most recent messages are sent, so long conversations stay within the request limits.
export const MAX_HISTORY_MESSAGES = 20;

// DOM id of the message box, focused when the mentor opens.
export const MENTOR_INPUT_ID = 'mentor-message';

// Suggested first questions. `message` is what gets sent; {language} is replaced with the language name.
export const TOPIC_PROMPTS = [
  { label: 'Explain this simply', message: 'Explain this topic simply, as if I were new to it.' },
  {
    label: 'Give me a practical example',
    message:
      'Give me a short, practical example for this topic (code, commands or configuration where it fits).',
  },
  { label: 'Common mistakes', message: 'What are the most common mistakes and misconceptions about this?' },
  { label: 'Quiz me with 3 questions', message: 'Quiz me with 3 questions on this topic, one at a time.' },
  {
    label: 'How would an interviewer ask about this?',
    message: 'How would an interviewer ask about this topic, and what would a strong answer cover?',
  },
];

export const GENERAL_PROMPTS = [
  {
    label: 'What should I learn next?',
    message: 'Based on a typical {language} path, what should I focus on next?',
  },
  {
    label: 'Explain a tricky concept',
    message: 'Pick a concept in {language} that learners often find tricky and explain it simply.',
  },
  { label: 'Quiz me with 3 questions', message: 'Quiz me with 3 {language} questions, one at a time.' },
  { label: 'How do interviews go?', message: 'What do {language} technical interviews usually cover?' },
];

// The suggestion offered for every other language track (comparisonTargets); {language} is its name.
export const COMPARE_PROMPT = {
  label: 'Compare with {language}',
  message: 'How does this compare with {language}? Show the differences side by side.',
};

// Keyboard shortcuts that open the mentor (shown in the launcher's tooltip).
export const MENTOR_SHORTCUT_KEY = 'j';
