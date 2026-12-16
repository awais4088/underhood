import { Bot } from 'lucide-react';
import { PREVIEW } from '../constants';

// The hero's mentor pane: a question and a short answer with a text diagram. Decorative.
export function PreviewMentorReply() {
  return (
    <div className="flex flex-col gap-3 bg-muted/30 p-5 sm:p-7">
      <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <Bot className="size-4 text-brand-ink" /> Mentor
      </p>
      <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-foreground px-3.5 py-2 text-sm text-background">
        {PREVIEW.question}
      </p>
      <div className="max-w-[95%] space-y-3 rounded-2xl rounded-bl-sm border bg-card px-3.5 py-3 text-sm">
        <p>{PREVIEW.answer}</p>
        <pre className="overflow-x-auto rounded-lg bg-brand-deep px-3 py-2.5 font-mono text-[12px] leading-5 text-slate-100">
          {PREVIEW.diagram.join('\n')}
        </pre>
      </div>
      <div className="mt-auto flex items-center gap-2 rounded-xl border bg-background px-3 py-2 text-sm text-muted-foreground">
        Ask about this topic
        <span className="ml-0.5 inline-block h-4 w-px bg-brand motion-safe:animate-blink" />
      </div>
    </div>
  );
}
