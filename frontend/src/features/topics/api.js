import { api } from '@/lib/apiClient';
import { topicPath } from '@/lib/apiPaths';

export const topicsApi = {
  get: (languageId, topicId, { signal } = {}) => api.get(topicPath(languageId, topicId), { signal }),
  getLesson: (languageId, topicId, { signal } = {}) =>
    api.get(`${topicPath(languageId, topicId)}/lesson`, { signal }),
  regenerateLesson: (languageId, topicId) => api.post(`${topicPath(languageId, topicId)}/lesson/regenerate`),
  markLearned: (languageId, topicId) => api.put(`${topicPath(languageId, topicId)}/learned`),
  unmarkLearned: (languageId, topicId) => api.delete(`${topicPath(languageId, topicId)}/learned`),
};
