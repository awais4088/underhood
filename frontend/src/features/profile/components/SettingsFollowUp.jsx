import { useEffect, useRef } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ABOUT_MAX_LENGTH } from '../constants';
import { ChatBubble } from './ChatBubble';

// The AI's question when it needs one more detail to read the learner's words in Settings, with a box for
// the answer (Enter or "Save changes" sends it). The answer box takes focus.
export function SettingsFollowUp({ question, reply, onReplyChange, onSubmit }) {
  const inputRef = useRef(null);
  useEffect(() => inputRef.current?.focus(), [question]);

  return (
    <div className="space-y-3 rounded-xl border bg-muted/30 p-4">
      <div aria-live="polite">
        <ChatBubble role="assistant">{question}</ChatBubble>
      </div>
      <div className="space-y-1.5 pl-11">
        <Label htmlFor="profile-follow-up">Your answer</Label>
        <Input
          id="profile-follow-up"
          ref={inputRef}
          value={reply}
          maxLength={ABOUT_MAX_LENGTH}
          onChange={(event) => onReplyChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onSubmit();
            }
          }}
          className="h-10 bg-background"
        />
      </div>
    </div>
  );
}
