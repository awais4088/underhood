import { createContext, useContext, useSyncExternalStore } from 'react';
import { useIsMutating, useMutation, useMutationState } from '@tanstack/react-query';
import { queryKeys } from '@/lib/queryKeys';
import { mentorApi } from './api';
import { MAX_HISTORY_MESSAGES, MENTOR_ROLES } from './constants';
import {
  appendMessage,
  conversationKey,
  getConversation,
  getDraft,
  removeMessage,
  setDraft,
  subscribe,
} from './store';
import { restoreDraft } from './utils';

// Sends a conversation (ending with the learner's new message) to the language-aware mentor. The reply
// is added to the stored conversation; on failure the message leaves the conversation and goes back
// into the draft. Both happen even if the mentor was closed or the page changed in the meantime.
export function useMentorChat(languageId, topicId) {
  const key = conversationKey(languageId, topicId);
  return useMutation({
    mutationKey: queryKeys.mentorChat(languageId, topicId),
    mutationFn: ({ compareWithLanguageId, messages }) =>
      mentorApi.chat(languageId, {
        topicId,
        compareWithLanguageId,
        messages: messages.slice(-MAX_HISTORY_MESSAGES),
      }),
    onSuccess: (reply) => appendMessage(key, { role: MENTOR_ROLES.ASSISTANT, content: reply.content }),
    onError: (_error, { messages }) => {
      const userMessage = messages.at(-1);
      removeMessage(key, userMessage);
      setDraft(key, restoreDraft(userMessage.content, getDraft(key)));
    },
  });
}

// Whether a reply is on its way, and the error of the latest message if it failed.
export function useMentorChatStatus(languageId, topicId) {
  const mutationKey = queryKeys.mentorChat(languageId, topicId);
  const isThinking = useIsMutating({ mutationKey }) > 0;
  const states = useMutationState({ filters: { mutationKey }, select: (mutation) => mutation.state });
  const latest = states.at(-1);
  return { isThinking, error: latest?.status === 'error' ? latest.error : null };
}

// ---- client state ----

// The stored messages of a conversation (store.js), re-rendering when they change.
export function useMentorConversation(key) {
  return useSyncExternalStore(subscribe, () => getConversation(key));
}

// The unsent message of a conversation, kept across closing the mentor and navigating.
export function useMentorDraft(key) {
  const draft = useSyncExternalStore(subscribe, () => getDraft(key));
  return [draft, (value) => setDraft(key, value)];
}

// Opens the mentor from anywhere on a track page: `openMentor()`, or `askAbout(text)` to quote a
// text selection in the draft. Provided by MentorProvider (TrackLayout).
export const MentorContext = createContext(null);

export function useMentor() {
  const context = useContext(MentorContext);
  if (!context) throw new Error('useMentor must be used inside MentorProvider.');
  return context;
}
