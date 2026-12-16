import { api } from '@/lib/apiClient';
import { languagePath } from '@/lib/apiPaths';

export const interviewsApi = {
  // filters: { topicId, status }
  list: (languageId, { topicId, status } = {}, { signal } = {}) =>
    api.get(`${languagePath(languageId)}/interviews`, { params: { topic_id: topicId, status }, signal }),
  start: (languageId, topicIds) =>
    api.post(`${languagePath(languageId)}/interviews`, { topic_ids: topicIds }),
  get: (interviewId, { signal } = {}) => api.get(`/interviews/${interviewId}`, { signal }),
  answer: (interviewId, content) => api.post(`/interviews/${interviewId}/answer`, { content }),
  // Retries the next step (question or evaluation) after an AI failure.
  continue: (interviewId) => api.post(`/interviews/${interviewId}/continue`),
  abandon: (interviewId) => api.post(`/interviews/${interviewId}/abandon`),
};
