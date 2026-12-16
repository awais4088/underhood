import { CHAT_FALLBACK_MESSAGE } from '../constants';
import { CHAT_PHASE } from '../utils';

// Reads new assistant messages to screen readers (polite), without repeating what the learner typed.
export function ChatAnnouncer({ state }) {
  const last = state.conversation.at(-1);
  let text = '';
  if (state.phase === CHAT_PHASE.COMPOSING && last?.role === 'assistant') text = last.content;
  if (state.phase === CHAT_PHASE.FALLBACK) text = CHAT_FALLBACK_MESSAGE;
  if (state.phase === CHAT_PHASE.REVIEW && state.draft?.summary) {
    text = `Here's what I understood. ${state.draft.summary}`;
  }

  return (
    <p className="sr-only" aria-live="polite">
      {text}
    </p>
  );
}
