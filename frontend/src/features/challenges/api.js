import { api } from '@/lib/apiClient';
import { topicPath } from '@/lib/apiPaths';

export const challengesApi = {
  listForTopic: (languageId, topicId, { signal } = {}) =>
    api.get(`${topicPath(languageId, topicId)}/challenges`, { signal }),
  start: (languageId, topicId) => api.post(`${topicPath(languageId, topicId)}/challenges`),
  submit: (challengeId, { code, testsPassed, testsTotal }) =>
    api.post(`/challenges/${challengeId}/submit`, {
      code,
      tests_passed: testsPassed,
      tests_total: testsTotal,
    }),
};
