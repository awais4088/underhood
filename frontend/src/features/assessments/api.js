import { api } from '@/lib/apiClient';
import { topicPath } from '@/lib/apiPaths';

export const assessmentsApi = {
  listForTopic: (languageId, topicId, { signal } = {}) =>
    api.get(`${topicPath(languageId, topicId)}/assessments`, { signal }),
  start: (languageId, topicId) => api.post(`${topicPath(languageId, topicId)}/assessments`),
  get: (assessmentId, { signal } = {}) => api.get(`/assessments/${assessmentId}`, { signal }),
  // answers: one entry per question; option index for multiple choice, text for short answer.
  submit: (assessmentId, answers) => api.post(`/assessments/${assessmentId}/submit`, { answers }),
};
