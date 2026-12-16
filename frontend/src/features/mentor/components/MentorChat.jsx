import { useState } from 'react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { useLanguages } from '@/features/languages/hooks';
import { MENTOR_ROLES } from '../constants';
import { useMentorChat, useMentorChatStatus, useMentorConversation, useMentorDraft } from '../hooks';
import { conversationKey, setConversation } from '../store';
import { effectiveComparison } from '../utils';
import { MentorConversation } from './MentorConversation';
import { MentorMessageForm } from './MentorMessageForm';
import { MentorSheetHeader } from './MentorSheetHeader';
import { MentorSuggestions } from './MentorSuggestions';

// One mentor conversation (per language + topic): header, messages or suggested questions, and the
// message box. Render with key={conversationKey} so switching topics switches conversations.
export function MentorChat({ language, topicId, compareWithLanguageId, onCompareWithChange }) {
  const key = conversationKey(language.id, topicId);
  const messages = useMentorConversation(key);
  const [draft, setDraft] = useMentorDraft(key);
  const mentorChat = useMentorChat(language.id, topicId);
  const { isThinking, error } = useMentorChatStatus(language.id, topicId);
  const [dismissedError, setDismissedError] = useState(null);
  const { data: languages } = useLanguages();

  function send(text, compareWith = compareWithLanguageId) {
    const content = text.trim();
    if (!content || isThinking) return;
    const conversation = [...messages, { role: MENTOR_ROLES.USER, content }];
    setConversation(key, conversation);
    setDraft('');
    mentorChat.mutate({
      compareWithLanguageId: effectiveComparison(language, languages, compareWith),
      messages: conversation,
    });
  }

  function askSuggestion(suggestion) {
    if (suggestion.compareWithLanguageId) onCompareWithChange(suggestion.compareWithLanguageId);
    send(suggestion.message, suggestion.compareWithLanguageId ?? compareWithLanguageId);
  }

  function clearConversation() {
    setConversation(key, []);
    setDismissedError(error);
  }

  const visibleError = error && error !== dismissedError ? error : null;

  return (
    <>
      <MentorSheetHeader
        language={language}
        topicId={topicId}
        compareWithLanguageId={compareWithLanguageId}
        onCompareWithChange={onCompareWithChange}
        canClear={messages.length > 0 && !isThinking}
        onClear={clearConversation}
      />
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {messages.length === 0 && !isThinking ? (
          <MentorSuggestions language={language} hasTopic={Boolean(topicId)} onAsk={askSuggestion} />
        ) : (
          <MentorConversation messages={messages} isThinking={isThinking} />
        )}
        {visibleError && (
          <div className="px-4 pb-4">
            <ErrorBanner
              error={visibleError}
              title="The mentor couldn't answer"
              onRetry={draft.trim() ? () => send(draft) : undefined}
            />
          </div>
        )}
      </div>
      <MentorMessageForm
        draft={draft}
        onDraftChange={setDraft}
        onSend={() => send(draft)}
        isSending={isThinking}
      />
    </>
  );
}
