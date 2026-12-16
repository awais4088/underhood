import { useMutation } from '@tanstack/react-query';
import { mentorApi } from './api';
import { MAX_HISTORY_MESSAGES } from './constants';

// Sends the recent conversation to the language-aware mentor; resolves to { content }.
export function useMentorChat(languageId) {
  return useMutation({
    mutationFn: ({ topicId, compareWithLanguageId, messages }) =>
      mentorApi.chat(languageId, {
        topicId,
        compareWithLanguageId,
        messages: messages.slice(-MAX_HISTORY_MESSAGES),
      }),
  });
}
