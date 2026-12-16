// Mentor conversations and unsent drafts, kept in memory for the browser session, one per
// language + topic (`conversationKey`). Switching topics or tracks and coming back keeps both, and a
// reply that arrives after navigating away still lands in its conversation. Components read it through
// useMentorConversation / useMentorDraft (hooks.js), which subscribe to changes.
const conversations = new Map();
const drafts = new Map();
const listeners = new Set();
const EMPTY_CONVERSATION = [];

export const conversationKey = (languageId, topicId) => `${languageId}:${topicId ?? 'general'}`;

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getConversation = (key) => conversations.get(key) ?? EMPTY_CONVERSATION;

export function setConversation(key, messages) {
  conversations.set(key, messages);
  notify();
}

export const appendMessage = (key, message) => setConversation(key, [...getConversation(key), message]);

export const removeMessage = (key, message) =>
  setConversation(
    key,
    getConversation(key).filter((candidate) => candidate !== message),
  );

export const getDraft = (key) => drafts.get(key) ?? '';

export function setDraft(key, draft) {
  drafts.set(key, draft);
  notify();
}
