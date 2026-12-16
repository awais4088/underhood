import { api } from '@/lib/apiClient';
import { profileRequestBody } from './utils';

export const profileApi = {
  // Saves the learning profile; returns the updated user (with `profile` and `onboarded: true`).
  save: (values) => api.put('/auth/me/profile', profileRequestBody(values)),
};
