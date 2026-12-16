import { MessageCircleQuestion } from 'lucide-react';
import { useLanguages } from '@/features/languages/hooks';
import { useAiStatus } from '@/features/system/hooks';
import { COMPARE_PROMPT, GENERAL_PROMPTS, TOPIC_PROMPTS } from '../constants';
import { comparisonTargets } from '../utils';

const fill = (text, languageName) => text.replaceAll('{language}', languageName);

// Shown while a conversation is empty: what the mentor is for and questions to start with.
export function MentorSuggestions({ language, hasTopic, onAsk }) {
  const { data: languages } = useLanguages();
  const { isAiMissing } = useAiStatus();
  const otherLanguages = comparisonTargets(language, languages);
  const prompts = (hasTopic ? TOPIC_PROMPTS : GENERAL_PROMPTS).map((prompt) => ({
    label: fill(prompt.label, language.name),
    message: fill(prompt.message, language.name),
  }));
  const comparePrompts = hasTopic
    ? otherLanguages.map((other) => ({
        label: fill(COMPARE_PROMPT.label, other.name),
        message: fill(COMPARE_PROMPT.message, other.name),
        compareWithLanguageId: other.id,
      }))
    : [];

  return (
    <div className="flex flex-1 flex-col justify-end gap-4 p-4">
      <div className="space-y-1 text-center">
        <MessageCircleQuestion className="mx-auto size-8 text-track-ink" aria-hidden />
        <p className="font-medium">Stuck or curious? Ask the mentor.</p>
        <p className="text-sm text-muted-foreground">
          Type a question below, select text in a lesson and choose “Ask mentor”, or start with one of these:
        </p>
      </div>
      <ul className="flex flex-wrap justify-center gap-2" aria-label="Suggested questions">
        {[...prompts, ...comparePrompts].map((prompt) => (
          <li key={prompt.label}>
            <button
              type="button"
              onClick={() => onAsk(prompt)}
              disabled={isAiMissing}
              className="rounded-full disabled:pointer-events-none disabled:opacity-50 border bg-card px-3 py-1.5 text-left text-sm transition-colors outline-none hover:border-track/50 hover:bg-track/10 focus-visible:ring-2 focus-visible:ring-ring"
            >
              {prompt.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
