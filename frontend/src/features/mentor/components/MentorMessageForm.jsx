import { Send } from 'lucide-react';
import { CharacterCount } from '@/components/common/CharacterCount';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MAX_MESSAGE_LENGTH } from '../constants';

const MESSAGE_COUNT_ID = 'mentor-message-count';

// The message box under the mentor conversation. The draft is controlled by MentorPanel, so a message
// that fails to send can be put back.
export function MentorMessageForm({ draft, onDraftChange, onSend, isSending }) {
  const canSend = Boolean(draft.trim()) && !isSending;

  function handleSubmit(event) {
    event.preventDefault();
    if (canSend) onSend();
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-2">
      <Textarea
        aria-label="Message to the mentor"
        aria-describedby={MESSAGE_COUNT_ID}
        rows={3}
        maxLength={MAX_MESSAGE_LENGTH}
        value={draft}
        onChange={(event) => onDraftChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) handleSubmit(event);
        }}
        placeholder="Why does this behave like that? Ctrl+Enter to send."
      />
      <div className="flex items-center justify-between gap-2">
        <CharacterCount id={MESSAGE_COUNT_ID} length={draft.length} maxLength={MAX_MESSAGE_LENGTH} />
        <Button type="submit" size="sm" disabled={!canSend}>
          <Send /> Ask
        </Button>
      </div>
    </form>
  );
}
