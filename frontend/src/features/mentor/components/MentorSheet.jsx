import { Sheet, SheetContent } from '@/components/ui/sheet';
import { MENTOR_INPUT_ID } from '../constants';
import { conversationKey } from '../store';
import { MentorChat } from './MentorChat';

// The mentor as a right-side sheet: full width on mobile, 28rem on larger screens. Opening it focuses
// the message box; closing it returns focus to where it was.
export function MentorSheet({
  open,
  onOpenChange,
  language,
  topicId,
  compareWithLanguageId,
  onCompareWithChange,
}) {
  const key = conversationKey(language.id, topicId);

  function focusMessageBox(event) {
    event.preventDefault();
    const input = document.getElementById(MENTOR_INPUT_ID);
    input?.focus();
    input?.setSelectionRange(input.value.length, input.value.length);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md" onOpenAutoFocus={focusMessageBox}>
        <MentorChat
          key={key}
          language={language}
          topicId={topicId}
          compareWithLanguageId={compareWithLanguageId}
          onCompareWithChange={onCompareWithChange}
        />
      </SheetContent>
    </Sheet>
  );
}
