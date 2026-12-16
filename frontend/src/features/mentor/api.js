import { api } from '@/lib/apiClient';
import { languagePath } from '@/lib/apiPaths';

export const mentorApi = {
  // messages: [{ role: 'user' | 'assistant', content }]
  chat: (languageId, { topicId, compareWithLanguageId, messages }) =>
    api.post(`${languagePath(languageId)}/mentor`, {
      topic_id: topicId ?? null,
      compare_with: compareWithLanguageId ?? null,
      messages,
    }),
};
