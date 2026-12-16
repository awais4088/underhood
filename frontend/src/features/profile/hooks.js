import { useMutation } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/hooks';
import { profileApi } from './api';

// Saves the learning profile and puts the returned user in the session, so the onboarding guard lets
// the learner in and later AI requests are made for the new profile.
export function useSaveProfile() {
  const { updateUser } = useAuth();
  return useMutation({
    mutationFn: profileApi.save,
    onSuccess: (user) => updateUser(user),
  });
}
