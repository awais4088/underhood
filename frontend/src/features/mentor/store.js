// Keeps mentor conversations in memory for the browser session, one per language + topic,
// so switching topics or tracks and coming back keeps the conversation.
const conversations = new Map();

export const conversationKey = (languageId, topicId) => `${languageId}:${topicId ?? 'general'}`;

export function loadConversation(key) {
  return conversations.get(key) ?? [];
}

export function saveConversation(key, messages) {
  conversations.set(key, messages);
}
