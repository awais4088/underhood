import { api } from '@/lib/apiClient';

export const systemApi = {
  // { status, ai_configured, ai_model }
  health: ({ signal } = {}) => api.get('/health', { signal }),
};
