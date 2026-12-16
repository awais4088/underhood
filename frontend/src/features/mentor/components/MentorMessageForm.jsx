import { Send } from 'lucide-react';
import { CharacterCount } from '@/components/common/CharacterCount';
import { AiButton } from '@/features/system/components/AiButton';
import { Textarea } from '@/components/ui/textarea';
import { MAX_MESSAGE_LENGTH, MENTOR_INPUT_ID } from '../constants';

const MESSAGE_HINT_ID = 'mentor-message-hint';

// The message box at the bottom of the mentor. Enter sends, Shift+Enter adds a new line. The draft is
// stored per conversation, so a message that fails to send comes back here.
export function MentorMessageForm({ draft, onDraftChange, onSend, isSending }) {
  const canSend = Boolean(draft.trim()) && !isSending;

  function handleSubmit(event) {
    event.preventDefault();
    if (canSend) onSend();
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) handleSubmit(event);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 border-t bg-background p-3">
      <Textarea
        id={MENTOR_INPUT_ID}
        aria-label="Message to the mentor"
        aria-describedby={MESSAGE_HINT_ID}
        rows={3}
        maxLength={MAX_MESSAGE_LENGTH}
        value={draft}
        onChange={(event) => onDraftChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask a question…"
        className="max-h-48 resize-none"
      />
      <div className="flex items-center justify-between gap-2">
        <div id={MESSAGE_HINT_ID} className="text-xs text-muted-foreground">
          <p>Enter to send · Shift+Enter for a new line</p>
          <CharacterCount length={draft.length} maxLength={MAX_MESSAGE_LENGTH} />
        </div>
        <AiButton
          type="submit"
          size="sm"
          disabled={!canSend}
          className="bg-track text-track-foreground hover:bg-track/90"
        >
          <Send aria-hidden /> Send
        </AiButton>
      </div>
    </form>
  );
}
