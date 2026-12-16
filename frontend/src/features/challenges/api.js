import { api } from '@/lib/apiClient';
import { topicPath } from '@/lib/apiPaths';

export const challengesApi = {
  listForTopic: (languageId, topicId, { signal } = {}) =>
    api.get(`${topicPath(languageId, topicId)}/challenges`, { signal }),
  start: (languageId, topicId) => api.post(`${topicPath(languageId, topicId)}/challenges`),
  // Challenges with tests send the browser's result; an AI-reviewed task sends only the answer.
  submit: (challengeId, { code, testsPassed, testsTotal }) =>
    api.post(
      `/challenges/${challengeId}/submit`,
      testsTotal === undefined ? { code } : { code, tests_passed: testsPassed, tests_total: testsTotal },
    ),
};
