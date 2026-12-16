import { MAX_MESSAGE_LENGTH } from './constants';

// Puts a failed message back in the box, before anything typed since it was sent.
export const restoreDraft = (failedMessage, typedSince) =>
  (typedSince.trim() ? `${failedMessage}\n\n${typedSince}` : failedMessage).slice(0, MAX_MESSAGE_LENGTH);

// Longest quote taken from a text selection, so a question still fits in the message.
export const MAX_QUOTE_LENGTH = 1500;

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
