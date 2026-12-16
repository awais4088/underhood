import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/apiClient';
import { EMPTY_PROFILE } from './constants';
import {
  buildingStepStatus,
  canSendMessage,
  CHAT_PHASE,
  chatReducer,
  hasProfileChanges,
  INITIAL_CHAT_STATE,
  isBuildingFinished,
  isProfileComplete,
  mergeInterpretedProfile,
  profileFormValues,
  profileRequestBody,
  unavailableSubjectsNote,
} from './utils';

const saved = {
  goal: 'interview_prep',
  experience: 'junior',
  focus: 'backend',
  heard_from: 'other',
  heard_from_other: 'A meetup',
  about: 'Backend dev with 2 years in Python.',
  summary: 'A junior backend developer preparing for interviews.',
  notes: 'Old note',
  completed_at: '2026-12-01',
};

const ABOUT = 'Final-year CS student looking for a frontend internship';
const READY = {
  status: 'ready',
  profile: {
    experience: 'student',
    goal: 'interview_prep',
    focus: 'frontend',
    summary: 'A final-year student aiming for a frontend internship.',
    about: ABOUT,
    tracks: ['javascript'],
    requested_unavailable: ['Java'],
  },
};

const run = (actions, state = INITIAL_CHAT_STATE) => actions.reduce(chatReducer, state);
const typed = (text) => ({ type: 'typed', text });
const apiError = (status, code) => new ApiError(status, code ? { code, detail: 'Nope.' } : null);

describe('learning profile form', () => {
  it('fills the form from the saved profile; older profiles get empty words', () => {
    expect(profileFormValues(null)).toEqual(EMPTY_PROFILE);
    const values = profileFormValues({ ...saved, about: null, summary: null });
    expect(values.about).toBe('');
    expect(values.summary).toBe('');
    expect(values).not.toHaveProperty('notes');
  });

  it('is complete once level, goal and focus are chosen (how they heard is optional)', () => {
    expect(isProfileComplete(EMPTY_PROFILE)).toBe(false);
    expect(isProfileComplete({ ...saved, heard_from: null })).toBe(true);
  });

  it('sends trimmed text, tracks and subjects, and leaves out empty optional fields', () => {
    expect(
      profileRequestBody({
        ...EMPTY_PROFILE,
        ...READY.profile,
        about: `  ${ABOUT} `,
        heard_from: 'youtube',
        heard_from_other: 'ignored',
      }),
    ).toEqual({
      goal: 'interview_prep',
      experience: 'student',
      focus: 'frontend',
      about: ABOUT,
      summary: 'A final-year student aiming for a frontend internship.',
      heard_from: 'youtube',
      tracks: ['javascript'],
      requested_unavailable: ['Java'],
    });
    expect(
      profileRequestBody({ ...EMPTY_PROFILE, goal: 'curiosity', experience: 'mid', focus: 'data' }),
    ).toEqual({
      goal: 'curiosity',
      experience: 'mid',
      focus: 'data',
    });
  });

  it('notices unsaved changes, ignoring whitespace-only edits', () => {
    const values = profileFormValues(saved);
    expect(hasProfileChanges(values, saved)).toBe(false);
    expect(hasProfileChanges({ ...values, about: `${saved.about}  ` }, saved)).toBe(false);
    expect(hasProfileChanges({ ...values, focus: 'data' }, saved)).toBe(true);
  });

  it('takes the AI reading in Settings, except chips changed by hand', () => {
    const values = { ...profileFormValues(saved), focus: 'data' };
    const interpreted = {
      experience: 'mid',
      goal: 'upskill_at_work',
      focus: 'backend',
      summary: 'New.',
      about: 'New words here.',
    };
    expect(mergeInterpretedProfile(values, interpreted, ['focus'])).toMatchObject({
      experience: 'mid',
      goal: 'upskill_at_work',
      focus: 'data',
      summary: 'New.',
      about: 'New words here.',
      heard_from: 'other',
    });
  });

  it('names subjects we do not offer honestly', () => {
    expect(unavailableSubjectsNote([])).toBeNull();
    expect(unavailableSubjectsNote(['Java'])).toBe("Java isn't available yet. We've noted your interest.");
    expect(unavailableSubjectsNote(['Java', 'Go', 'Rust'])).toBe(
      "Java, Go and Rust aren't available yet. We've noted your interest.",
    );
  });
});

describe('onboarding chat', () => {
  it('sends the first message only from 20 characters, and nothing over 600', () => {
    expect(canSendMessage(run([typed('Student, I like JS')]))).toBe(false);
    expect(canSendMessage(run([typed('   short            ')]))).toBe(false);
    expect(canSendMessage(run([typed(ABOUT)]))).toBe(true);
    expect(canSendMessage(run([typed('x'.repeat(601))]))).toBe(false);
    expect(run([typed('too short'), { type: 'sent' }]).phase).toBe(CHAT_PHASE.COMPOSING);
  });

  it('asks follow-up questions, takes short answers, then shows the summary', () => {
    let state = run([typed(`  ${ABOUT}  `), { type: 'sent' }]);
    expect(state.phase).toBe(CHAT_PHASE.THINKING);
    expect(state.conversation).toEqual([{ role: 'user', content: ABOUT }]);
    expect(state.input).toBe('');

    for (const question of ['Which language do you know best?', 'How many hours a week?', 'Anything else?']) {
      state = run([{ type: 'answered', answer: { status: 'needs_more', question } }], state);
      expect(state.phase).toBe(CHAT_PHASE.COMPOSING);
      expect(state.conversation.at(-1)).toEqual({ role: 'assistant', content: question });
      expect(canSendMessage(run([typed('JS')], state))).toBe(true);
      state = run([typed('JS'), { type: 'sent' }], state);
    }
    expect(state.conversation.filter((message) => message.role === 'user')).toHaveLength(4);

    state = run([{ type: 'answered', answer: READY }], state);
    expect(state.phase).toBe(CHAT_PHASE.REVIEW);
    expect(state.draft).toMatchObject({ experience: 'student', focus: 'frontend', tracks: ['javascript'] });
  });

  it('lets the learner change chips and needs at least one track to confirm', () => {
    let state = run([typed(ABOUT), { type: 'sent' }, { type: 'answered', answer: READY }]);
    state = run([{ type: 'changed', field: 'experience', value: 'fresher' }], state);
    expect(state.draft.experience).toBe('fresher');
    expect(run([{ type: 'changed', field: 'tracks', value: [] }, { type: 'confirmed' }], state).phase).toBe(
      CHAT_PHASE.REVIEW,
    );
    state = run([{ type: 'confirmed' }], state);
    expect(state.phase).toBe(CHAT_PHASE.HEARD_FROM);
    state = run([{ type: 'heard_from', value: null }], state);
    expect(state.phase).toBe(CHAT_PHASE.BUILDING);
    expect(profileRequestBody(state.draft)).not.toHaveProperty('heard_from');
  });

  it('puts a refused first message back in the box', () => {
    const state = run([
      typed(ABOUT),
      { type: 'sent' },
      { type: 'failed', error: apiError(422, 'invalid_request') },
    ]);
    expect(state.phase).toBe(CHAT_PHASE.COMPOSING);
    expect(state.input).toBe(ABOUT);
    expect(state.conversation).toEqual([]);
    expect(state.error.code).toBe('invalid_request');
  });

  it.each([
    ['ai_not_configured', 503],
    ['ai_unavailable', 503],
    ['ai_rate_limited', 429],
    ['too_many_attempts', 429],
    [null, 0],
  ])('switches to the choice cards on %s, keeping the learner’s words', (code, status) => {
    const state = run([typed(ABOUT), { type: 'sent' }, { type: 'failed', error: apiError(status, code) }]);
    expect(state.phase).toBe(CHAT_PHASE.FALLBACK);
    expect(state.draft.about).toBe(ABOUT);
    const reviewed = run(
      [{ type: 'choices_made', values: { goal: 'curiosity', experience: 'student', focus: 'frontend' } }],
      state,
    );
    expect(reviewed.phase).toBe(CHAT_PHASE.REVIEW);
    expect(reviewed.draft).toMatchObject({ goal: 'curiosity', about: ABOUT, summary: '', tracks: [] });
  });

  it('falls back on an unexpected answer and starts over cleanly', () => {
    const state = run([typed(ABOUT), { type: 'sent' }, { type: 'answered', answer: { status: 'odd' } }]);
    expect(state.phase).toBe(CHAT_PHASE.FALLBACK);
    expect(run([{ type: 'started_over' }], state)).toBe(INITIAL_CHAT_STATE);
  });
});

describe('building your profile', () => {
  const status = (index, overrides) =>
    buildingStepStatus({ index, revealed: 4, isSaved: false, isPathSettled: false, ...overrides });

  it('shows steps as they are revealed and checks them when their work is done', () => {
    expect(status(2, { revealed: 2 })).toBe('hidden');
    expect(status(0)).toBe('working');
    expect(status(0, { isSaved: true })).toBe('done');
    expect(status(3, { isSaved: true })).toBe('working');
    expect(status(3, { isSaved: true, isPathSettled: true })).toBe('done');
  });

  it('finishes only when every step is shown and done (a failed path build still settles)', () => {
    expect(isBuildingFinished({ revealed: 3, isSaved: true, isPathSettled: true })).toBe(false);
    expect(isBuildingFinished({ revealed: 4, isSaved: true, isPathSettled: false })).toBe(false);
    expect(isBuildingFinished({ revealed: 4, isSaved: true, isPathSettled: true })).toBe(true);
  });
});
