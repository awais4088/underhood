// Pure helpers for the learning profile form. Unit-tested in utils.test.js.
import { EMPTY_PROFILE, HEARD_FROM_OTHER, PROFILE_QUESTIONS } from './constants';

// Form values from the user's saved profile (or empty ones before onboarding).
export function profileFormValues(profile) {
  return {
    ...EMPTY_PROFILE,
    ...Object.fromEntries(Object.entries(profile ?? {}).filter(([, value]) => value !== null)),
  };
}

// True when the question of `field` has an answer (the "Somewhere else" text is optional).
export const isAnswered = (values, field) => Boolean(values[field]);

// True when every question has an answer, so the profile can be saved.
export const isProfileComplete = (values) =>
  PROFILE_QUESTIONS.every((question) => isAnswered(values, question.field));

// The request body of PUT /api/auth/me/profile: trimmed text, optional fields left out when empty.
export function profileRequestBody(values) {
  const body = {
    goal: values.goal,
    experience: values.experience,
    focus: values.focus,
    heard_from: values.heard_from,
  };
  const other = values.heard_from_other?.trim();
  if (values.heard_from === HEARD_FROM_OTHER && other) body.heard_from_other = other;
  const notes = values.notes?.trim();
  if (notes) body.notes = notes;
  return body;
}

// True when the form differs from the saved profile (compared as they would be sent).
export const hasProfileChanges = (values, profile) =>
  JSON.stringify(profileRequestBody(values)) !==
  JSON.stringify(profileRequestBody(profileFormValues(profile)));
