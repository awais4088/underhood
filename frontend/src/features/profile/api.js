import { api } from '@/lib/apiClient';
import { profileRequestBody } from './utils';

export const profileApi = {
  // Saves the learning profile; returns the updated user (with `profile` and `onboarded: true`).
  save: (values) => api.put('/auth/me/profile', profileRequestBody(values)),
  // Reads the conversation so far; returns { status: 'needs_more', question } or
  // { status: 'ready', profile }. Nothing is saved.
  interpret: (messages) => api.post('/auth/me/onboarding/interpret', { messages }),
};
