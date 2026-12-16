// Small values kept in localStorage. Every access is wrapped, because storage can be unavailable
// (private mode, quota, disabled cookies); then nothing is remembered and nothing breaks.

function readItem(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
}

function removeItem(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* storage unavailable */
  }
}

// The last topic visited in each language, so switching tracks returns you to your place.
const lastTopicKey = (languageId) => `last-topic:${languageId}`;

export const saveLastTopic = (languageId, topicId) => writeItem(lastTopicKey(languageId), topicId);

export const getLastTopic = (languageId) => readItem(lastTopicKey(languageId));

// Unsubmitted code of a coding challenge, so it survives switching tabs, pages and reloads.
const challengeDraftKey = (challengeId) => `challenge-draft:${challengeId}`;

export const saveChallengeDraft = (challengeId, code) => writeItem(challengeDraftKey(challengeId), code);

export const getChallengeDraft = (challengeId) => readItem(challengeDraftKey(challengeId));

export const clearChallengeDraft = (challengeId) => removeItem(challengeDraftKey(challengeId));

// Answers of a quiz (assessment) that isn't submitted yet, by attempt id, so they survive reloads and
// leaving the page. Stored as JSON: one entry per question (option index, text or null).
const quizDraftKey = (assessmentId) => `quiz-draft:${assessmentId}`;

export const saveQuizDraft = (assessmentId, answers) =>
  writeItem(quizDraftKey(assessmentId), JSON.stringify(answers));

export function getQuizDraft(assessmentId) {
  try {
    const answers = JSON.parse(readItem(quizDraftKey(assessmentId)));
    return Array.isArray(answers) ? answers : null;
  } catch {
    return null;
  }
}

export const clearQuizDraft = (assessmentId) => removeItem(quizDraftKey(assessmentId));

// The last app page a signed-in learner visited, per user id, so signing in again (or the server not
// having it yet) still returns them there. `last-track-path` is the last page inside a track, for
// "Continue where you left off" on Home.
const lastPathKey = (userId) => `last-path:${userId}`;
const lastTrackPathKey = (userId) => `last-track-path:${userId}`;

export const saveLastPath = (userId, path) => writeItem(lastPathKey(userId), path);

export const getLastPath = (userId) => readItem(lastPathKey(userId));

export const saveLastTrackPath = (userId, path) => writeItem(lastTrackPathKey(userId), path);

export const getLastTrackPath = (userId) => readItem(lastTrackPathKey(userId));

// Forgets the remembered pages of a user (after deleting the account).
export function clearLastPaths(userId) {
  removeItem(lastPathKey(userId));
  removeItem(lastTrackPathKey(userId));
}
