import { api } from '@/lib/apiClient';

// Public endpoints for the landing page (no account needed).
export const marketingApi = {
  catalog: ({ signal } = {}) => api.get('/catalog', { signal, authenticate: false }),
};
