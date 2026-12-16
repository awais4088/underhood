import { ArrowUp } from 'lucide-react';
import { CharacterCount } from '@/components/common/CharacterCount';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { BRAND_BUTTON_CLASSES } from '@/components/brand/brandClasses';
import { errorMessage } from '@/lib/errors';
import { cn } from '@/lib/utils';
import { ABOUT_MAX_LENGTH, CHAT_EXAMPLES, CHAT_PLACEHOLDER } from '../constants';
import { aboutCharactersToGo } from '../utils';

// The chat's box: Enter sends, Shift+Enter starts a new line. Before the first message: example chips that
// fill the box, and "At least 20 characters" until the text is long enough. `error` is a message the
// server refused (its text is back in the box).
export function ChatComposer({
  value,
  onChange,
  onSend,
  canSend,
  isFirstMessage,
  isBusy,
  error,
  textareaRef,
}) {
  const charactersToGo = isFirstMessage ? aboutCharactersToGo(value) : 0;

  function handleKeyDown(event) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (canSend) onSend();
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (canSend) onSend();
      }}
      className="space-y-3"
    >
      {isFirstMessage && (
        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
          role="group"
          aria-label="Examples"
        >
          {CHAT_EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                onChange(example);
                textareaRef.current?.focus();
              }}
              className="shrink-0 rounded-full border bg-card/80 px-3 py-1.5 text-left text-sm whitespace-nowrap sm:shrink sm:whitespace-normal text-muted-foreground shadow-xs backdrop-blur transition-colors hover:border-brand/50 hover:bg-brand/8 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {example}
            </button>
          ))}
        </div>
      )}
      <div className="relative rounded-2xl border bg-card shadow-lg shadow-black/5 transition-shadow focus-within:border-brand/60 focus-within:ring-[3px] focus-within:ring-brand/20 dark:shadow-black/30">
        <label htmlFor="onboarding-message" className="sr-only">
          {isFirstMessage ? 'Tell us about yourself' : 'Your answer'}
        </label>
        <Textarea
          id="onboarding-message"
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={ABOUT_MAX_LENGTH}
          placeholder={isFirstMessage ? CHAT_PLACEHOLDER.first : CHAT_PLACEHOLDER.reply}
          rows={2}
          aria-describedby="onboarding-message-hint onboarding-message-count"
          className="max-h-48 min-h-14 resize-none border-0 bg-transparent px-4 pt-3.5 pr-14 pb-3 text-base shadow-none focus-visible:ring-0 dark:bg-transparent md:text-base"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!canSend || isBusy}
          className={cn('absolute right-2.5 bottom-2.5 size-9 rounded-xl', BRAND_BUTTON_CLASSES)}
        >
          <ArrowUp aria-hidden />
          <span className="sr-only">Send</span>
        </Button>
      </div>
      <div className="flex min-h-5 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1 text-xs text-muted-foreground">
        <p id="onboarding-message-hint" aria-live="polite">
          {error ? (
            <span className="text-foreground">{errorMessage(error)}</span>
          ) : charactersToGo > 0 ? (
            `At least 20 characters (${charactersToGo} to go)`
          ) : (
            <span className="hidden sm:inline">Enter to send, Shift+Enter for a new line</span>
          )}
        </p>
        <CharacterCount id="onboarding-message-count" length={value.length} maxLength={ABOUT_MAX_LENGTH} />
      </div>
    </form>
  );
}
