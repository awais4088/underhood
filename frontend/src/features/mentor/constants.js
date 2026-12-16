export const MENTOR_ROLES = {
  USER: 'user',
  ASSISTANT: 'assistant',
};

export const NO_COMPARISON = 'none';

// Must match the backend limit in MentorMessage.content.
export const MAX_MESSAGE_LENGTH = 8000;
// Only the most recent messages are sent, so long conversations stay within the request limits.
export const MAX_HISTORY_MESSAGES = 20;
