import { useEffect, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MAX_MESSAGE_LENGTH, MENTOR_ROLES } from '../constants';
import { useMentorChat } from '../hooks';
import { conversationKey, loadConversation, saveConversation } from '../store';
import { MentorCompareSelect } from './MentorCompareSelect';
import { MentorMessageForm } from './MentorMessageForm';
import { MentorMessages } from './MentorMessages';

// Puts a failed message back in the box, before anything typed since it was sent.
const restoreDraft = (failedMessage, typedSince) =>
  (typedSince.trim() ? `${failedMessage}\n\n${typedSince}` : failedMessage).slice(0, MAX_MESSAGE_LENGTH);

// AI mentor for the current language and topic. Render with key={languageId + topicId}
// so each topic gets its own conversation.
export function MentorPanel({ languageId, topicId }) {
  const storageKey = conversationKey(languageId, topicId);
  const [messages, setMessages] = useState(() => loadConversation(storageKey));
  const [draft, setDraft] = useState('');
  const [compareWithLanguageId, setCompareWithLanguageId] = useState(null);
  const mentorChat = useMentorChat(languageId);

  useEffect(() => saveConversation(storageKey, messages), [storageKey, messages]);

  function sendMessage() {
    const userMessage = { role: MENTOR_ROLES.USER, content: draft.trim() };
    const conversation = [...messages, userMessage];
    setMessages(conversation);
    setDraft('');
    mentorChat.mutate(
      { topicId, compareWithLanguageId, messages: conversation },
      {
        onSuccess: (reply) =>
          setMessages((current) => [...current, { role: MENTOR_ROLES.ASSISTANT, content: reply.content }]),
        // Take the unanswered message out of the conversation and back into the box to edit or resend.
        onError: () => {
          setMessages((current) => current.filter((message) => message !== userMessage));
          setDraft((current) => restoreDraft(userMessage.content, current));
        },
      },
    );
  }

  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="size-4 text-track-ink" aria-hidden /> Mentor
        </CardTitle>
        <CardDescription>Ask about this topic. Answers stay specific to this language.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <MentorCompareSelect
          languageId={languageId}
          value={compareWithLanguageId}
          onChange={setCompareWithLanguageId}
        />
        {messages.length > 0 && (
          <ScrollArea className="h-80 pr-3">
            <MentorMessages messages={messages} />
          </ScrollArea>
        )}
        {mentorChat.isPending && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Thinking…
          </p>
        )}
        <ErrorBanner error={mentorChat.error} />
      </CardContent>
      <CardFooter>
        <MentorMessageForm
          draft={draft}
          onDraftChange={setDraft}
          onSend={sendMessage}
          isSending={mentorChat.isPending}
        />
      </CardFooter>
    </Card>
  );
}
