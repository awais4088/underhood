import { COMPARABLE_TRACK_KIND, MAX_MESSAGE_LENGTH } from './constants';

// Puts a failed message back in the box, before anything typed since it was sent.
export const restoreDraft = (failedMessage, typedSince) =>
  (typedSince.trim() ? `${failedMessage}\n\n${typedSince}` : failedMessage).slice(0, MAX_MESSAGE_LENGTH);

// Longest quote taken from a text selection, so a question still fits in the message.
export const MAX_QUOTE_LENGTH = 600; // leaves room in the message (MAX_MESSAGE_LENGTH) for the question

// Adds a quoted selection (Markdown "> ") to the end of a draft, ready for the learner's question.
export function quoteIntoDraft(draft, selectedText) {
  const text = selectedText.trim().replace(/\n{3,}/g, '\n\n');
  if (!text) return draft;
  const shortened = text.length > MAX_QUOTE_LENGTH ? `${text.slice(0, MAX_QUOTE_LENGTH).trimEnd()}…` : text;
  const quote = shortened
    .split('\n')
    .map((line) => (line.trim() ? `> ${line}` : '>'))
    .join('\n');
  const before = draft.trim() ? `${draft.trimEnd()}\n\n` : '';
  return `${before}${quote}\n\n`.slice(0, MAX_MESSAGE_LENGTH);
}

// True when a key press happens in a text field, where single-key shortcuts must not fire.
export function isTypingTarget(target) {
  if (!target || !(target instanceof Element)) return false;
  return Boolean(target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));
}

// Tracks the mentor can compare `track` with: other programming-language tracks, and only from a language
// track. Skill tracks (DevOps, databases...) have no comparisons (the API refuses them).
export function comparisonTargets(track, tracks = []) {
  if (track?.kind !== COMPARABLE_TRACK_KIND) return [];
  return tracks.filter((other) => other.kind === COMPARABLE_TRACK_KIND && other.id !== track.id);
}

// The comparison to send with a message: the chosen track if it is still a valid target, else none (e.g.
// after switching to a skill track).
export const effectiveComparison = (track, tracks, compareWithId) =>
  comparisonTargets(track, tracks).some((other) => other.id === compareWithId) ? compareWithId : null;
