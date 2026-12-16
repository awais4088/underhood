import { describe, expect, it } from 'vitest';
import { EMPTY_PROFILE } from './constants';
import { hasProfileChanges, isProfileComplete, profileFormValues, profileRequestBody } from './utils';

const saved = {
  goal: 'interview_prep',
  experience: 'junior',
  focus: 'backend',
  heard_from: 'other',
  heard_from_other: 'A meetup',
  notes: null,
};

describe('learning profile form', () => {
  it('fills the form from the saved profile, or empty before onboarding', () => {
    expect(profileFormValues(null)).toEqual(EMPTY_PROFILE);
    expect(profileFormValues(saved)).toEqual({ ...saved, notes: '' });
  });

  it('is complete once every question has an answer', () => {
    expect(isProfileComplete(EMPTY_PROFILE)).toBe(false);
    expect(isProfileComplete({ ...saved, heard_from_other: '' })).toBe(true);
  });

  it('sends trimmed text and leaves out empty or unused optional fields', () => {
    expect(profileRequestBody({ ...saved, notes: '  Keep it simple. ' })).toEqual({
      goal: 'interview_prep',
      experience: 'junior',
      focus: 'backend',
      heard_from: 'other',
      heard_from_other: 'A meetup',
      notes: 'Keep it simple.',
    });
    expect(profileRequestBody({ ...saved, heard_from: 'search', notes: '   ' })).toEqual({
      goal: 'interview_prep',
      experience: 'junior',
      focus: 'backend',
      heard_from: 'search',
    });
  });

  it('notices unsaved changes, ignoring whitespace-only edits', () => {
    const values = profileFormValues(saved);
    expect(hasProfileChanges(values, saved)).toBe(false);
    expect(hasProfileChanges({ ...values, notes: '  ' }, saved)).toBe(false);
    expect(hasProfileChanges({ ...values, focus: 'data' }, saved)).toBe(true);
  });
});
