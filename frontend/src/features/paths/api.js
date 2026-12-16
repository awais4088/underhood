import { api } from '@/lib/apiClient';
import { languagePath } from '@/lib/apiPaths';

// Personal learning paths (docs/LEARNING_PATHS.md).
export const pathsApi = {
  // The learner's path in a track: `{ kind: 'personal', ... }`, `{ kind: 'full' }`, or 404 path_not_built.
  get: (languageId, { signal } = {}) => api.get(`${languagePath(languageId)}/path`, { signal }),
  // Builds the path with one AI call if it is missing (idempotent); returns it.
  build: (languageId) => api.post(`${languagePath(languageId)}/path`),
};
