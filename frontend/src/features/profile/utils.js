// Pure helpers for the learning profile: the form values, the request body, and the onboarding chat's
// state machine. No React; unit-tested in utils.test.js.
import {
  ABOUT_MAX_LENGTH,
  ABOUT_MIN_LENGTH,
  EMPTY_PROFILE,
  HEARD_FROM_OTHER,
  PROFILE_CHIP_FIELDS,
} from './constants';

// Form values from the user's saved profile (or empty ones before onboarding). Older profiles have no
// `about`, `summary` or `tracks`: they stay empty.
export function profileFormValues(profile) {
  return {
    ...EMPTY_PROFILE,
    ...Object.fromEntries(
      Object.entries(profile ?? {}).filter(([field, value]) => value !== null && field in EMPTY_PROFILE),
    ),
  };
}

// True when the question of `field` has an answer.
export const isAnswered = (values, field) => Boolean(values[field]);

// True when level, goal and focus are chosen, so the profile can be saved.
export const isProfileComplete = (values) => PROFILE_CHIP_FIELDS.every((field) => Boolean(values[field]));

// The learner's words are long enough (at least ABOUT_MIN_LENGTH characters, not counting spaces around).
export const isAboutLongEnough = (text) => (text ?? '').trim().length >= ABOUT_MIN_LENGTH;

// How many more characters the first message needs (0 when it's enough).
export const aboutCharactersToGo = (text) => Math.max(0, ABOUT_MIN_LENGTH - (text ?? '').trim().length);

// The request body of PUT /api/auth/me/profile: trimmed text, optional fields left out when empty.
export function profileRequestBody(values) {
  const body = { goal: values.goal, experience: values.experience, focus: values.focus };
  const about = values.about?.trim();
  if (about) body.about = about;
  const summary = values.summary?.trim();
  if (summary) body.summary = summary;
  if (values.heard_from) body.heard_from = values.heard_from;
  const other = values.heard_from_other?.trim();
  if (values.heard_from === HEARD_FROM_OTHER && other) body.heard_from_other = other;
  if (values.tracks?.length) body.tracks = values.tracks;
  if (values.requested_unavailable?.length) body.requested_unavailable = values.requested_unavailable;
  return body;
}

// True when the form differs from the saved profile (compared as they would be sent).
export const hasProfileChanges = (values, profile) =>
  JSON.stringify(profileRequestBody(values)) !==
  JSON.stringify(profileRequestBody(profileFormValues(profile)));

// The profile draft from a `ready` answer of POST /api/auth/me/onboarding/interpret.
export function profileFromInterpretation(profile) {
  return {
    ...EMPTY_PROFILE,
    experience: profile.experience ?? null,
    goal: profile.goal ?? null,
    focus: profile.focus ?? null,
    summary: profile.summary ?? '',
    about: profile.about ?? '',
    tracks: profile.tracks ?? [],
    requested_unavailable: profile.requested_unavailable ?? [],
  };
}

// What the learner wrote in the chat, joined (the `about` of the choice cards when the AI is unavailable).
export const userWords = (conversation) =>
  conversation
    .filter((message) => message.role === 'user')
    .map((message) => message.content)
    .join('\n')
    .slice(0, ABOUT_MAX_LENGTH);

// ---- the onboarding chat ----

export const CHAT_PHASE = {
  COMPOSING: 'composing', // the learner writes (the first message or an answer to a question)
  THINKING: 'thinking', // waiting for the AI
  REVIEW: 'review', // "Here's what I understood": chips and tracks to check
  HEARD_FROM: 'heard_from', // the optional "How did you hear about us?"
  BUILDING: 'building', // saving the profile and building the first path
  FALLBACK: 'fallback', // the AI is unavailable: the choice cards
};

export const INITIAL_CHAT_STATE = {
  phase: CHAT_PHASE.COMPOSING,
  conversation: [], // what POST /onboarding/interpret gets: { role: 'user' | 'assistant', content }
  input: '',
  error: null, // a message the server refused (shown under the box; the text goes back in it)
  draft: null, // the profile to review and save
};

const userMessageCount = (conversation) => conversation.filter((message) => message.role === 'user').length;

// Whether the box's text can be sent: the first message needs ABOUT_MIN_LENGTH characters, an answer to a
// question just needs something; nothing over ABOUT_MAX_LENGTH, and only while composing.
export function canSendMessage(state) {
  if (state.phase !== CHAT_PHASE.COMPOSING) return false;
  const text = state.input.trim();
  if (text.length > ABOUT_MAX_LENGTH) return false;
  return userMessageCount(state.conversation) === 0 ? isAboutLongEnough(text) : text.length > 0;
}

// Errors that keep the chat going: the server refused the first message (too short). Anything else (the
// AI isn't set up, busy, unreachable, rate limited, too many messages, offline) switches to the cards.
export const isChatInputError = (error, conversation) =>
  error?.code === 'invalid_request' && userMessageCount(conversation) <= 1;

// The chat as a reducer, so every transition is testable without React.
export function chatReducer(state, action) {
  switch (action.type) {
    case 'typed':
      return { ...state, input: action.text, error: null };
    case 'sent': {
      if (!canSendMessage(state)) return state;
      const message = { role: 'user', content: state.input.trim() };
      return {
        ...state,
        phase: CHAT_PHASE.THINKING,
        conversation: [...state.conversation, message],
        input: '',
        error: null,
      };
    }
    case 'answered': {
      const { answer } = action;
      if (answer?.status === 'needs_more' && answer.question) {
        const question = { role: 'assistant', content: answer.question };
        return { ...state, phase: CHAT_PHASE.COMPOSING, conversation: [...state.conversation, question] };
      }
      if (answer?.status === 'ready' && answer.profile) {
        return { ...state, phase: CHAT_PHASE.REVIEW, draft: profileFromInterpretation(answer.profile) };
      }
      return chatReducer(state, { type: 'failed', error: null });
    }
    case 'failed': {
      if (isChatInputError(action.error, state.conversation)) {
        const last = state.conversation.at(-1);
        return {
          ...state,
          phase: CHAT_PHASE.COMPOSING,
          conversation: state.conversation.slice(0, -1),
          input: last?.content ?? state.input,
          error: action.error,
        };
      }
      const about = userWords(state.conversation);
      return { ...state, phase: CHAT_PHASE.FALLBACK, draft: { ...EMPTY_PROFILE, about } };
    }
    case 'choices_made':
      return { ...state, phase: CHAT_PHASE.REVIEW, draft: { ...state.draft, ...action.values } };
    case 'changed':
      return { ...state, draft: { ...state.draft, [action.field]: action.value } };
    case 'confirmed':
      return state.draft && isProfileComplete(state.draft) && state.draft.tracks.length > 0
        ? { ...state, phase: CHAT_PHASE.HEARD_FROM }
        : state;
    case 'heard_from':
      return {
        ...state,
        phase: CHAT_PHASE.BUILDING,
        draft: { ...state.draft, heard_from: action.value ?? null },
      };
    case 'back_to_review':
      return { ...state, phase: CHAT_PHASE.REVIEW };
    case 'started_over':
      return INITIAL_CHAT_STATE;
    default:
      return state;
  }
}

// ---- Settings ----

// The profile Settings saves after the AI re-read the learner's words: the AI's level, goal, focus and
// summary, except chips the learner changed by hand in this edit (`touchedFields`), which win. Tracks
// and how they heard about us stay as saved.
export function mergeInterpretedProfile(values, interpreted, touchedFields = []) {
  const merged = {
    ...values,
    summary: interpreted.summary ?? values.summary,
    about: interpreted.about ?? values.about,
  };
  for (const field of PROFILE_CHIP_FIELDS) {
    if (!touchedFields.includes(field) && interpreted[field]) merged[field] = interpreted[field];
  }
  return merged;
}

// The honest line for subjects the learner asked for that aren't offered: "Java isn't available yet." or
// "Java and Go aren't available yet." Null when there are none.
export function unavailableSubjectsNote(subjects) {
  const names = (subjects ?? []).map((subject) => subject.trim()).filter(Boolean);
  if (names.length === 0) return null;
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  return `${list} ${names.length > 1 ? "aren't" : "isn't"} available yet. We've noted your interest.`;
}

// ---- "Building your profile" ----

// The steps shown after "Looks right", in order. The first three are done once the profile is saved, the
// last once the first track's path is built (or failed: it is built later, on first open).
export const BUILDING_STEP_IDS = ['level', 'goal', 'tracks', 'path'];

// 'hidden' (not revealed yet), 'working' or 'done' for the step at `index`. `revealed` is how many steps
// the animation has shown so far.
export function buildingStepStatus({ index, revealed, isSaved, isPathSettled }) {
  if (index >= revealed) return 'hidden';
  const isDone = BUILDING_STEP_IDS[index] === 'path' ? isSaved && isPathSettled : isSaved;
  return isDone ? 'done' : 'working';
}

// Every step shown and done: time to go to Home.
export const isBuildingFinished = ({ revealed, isSaved, isPathSettled }) =>
  revealed >= BUILDING_STEP_IDS.length && isSaved && isPathSettled;
