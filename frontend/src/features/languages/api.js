import { api } from '@/lib/apiClient';
import { languagePath } from '@/lib/apiPaths';

export const languagesApi = {
  list: ({ signal } = {}) => api.get('/languages', { signal }),
  get: (languageId, { signal } = {}) => api.get(languagePath(languageId), { signal }),
  // The learner's chosen tracks (docs/LEARNING_PATHS.md, "Chosen tracks").
  addTrack: (languageId) => api.post(`/auth/me/tracks/${encodeURIComponent(languageId)}`),
  removeTrack: (languageId) => api.delete(`/auth/me/tracks/${encodeURIComponent(languageId)}`),
};
