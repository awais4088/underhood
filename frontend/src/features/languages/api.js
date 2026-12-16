import { api } from '@/lib/apiClient';
import { languagePath } from '@/lib/apiPaths';

export const languagesApi = {
  list: ({ signal } = {}) => api.get('/languages', { signal }),
  get: (languageId, { signal } = {}) => api.get(languagePath(languageId), { signal }),
};
