import { BookOpen, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useTopic } from '@/features/topics/hooks';
import { MentorCompareSelect } from './MentorCompareSelect';

// Title, what the mentor knows about (track and topic), the comparison language and "clear".
export function MentorSheetHeader({
  language,
  topicId,
  compareWithLanguageId,
  onCompareWithChange,
  canClear,
  onClear,
}) {
  const { data: topic } = useTopic(language.id, topicId);
  return (
    <SheetHeader className="gap-3 border-b p-4 pr-12">
      <div>
        <SheetTitle className="flex items-center gap-2">
          <Sparkles className="size-4 text-track-ink" aria-hidden /> Mentor
        </SheetTitle>
        <SheetDescription>
          {topicId
            ? `Ask anything about this topic. Answers stay specific to ${language.name}.`
            : `Ask anything about ${language.name}. Open a topic to ask about it specifically.`}
        </SheetDescription>
      </div>
      <ul aria-label="The mentor is answering about" className="flex flex-wrap gap-1.5 text-xs">
        <li className="flex items-center gap-1.5 rounded-full border px-2 py-0.5">
          <span className="size-2 rounded-full bg-track" aria-hidden />
          {language.track_name}
        </li>
        {topicId && (
          <li className="flex max-w-full min-w-0 items-center gap-1.5 rounded-full border px-2 py-0.5">
            <BookOpen className="size-3 shrink-0 text-muted-foreground" aria-hidden />
            <span className="truncate">{topic?.concept.title ?? 'This topic'}</span>
          </li>
        )}
      </ul>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <MentorCompareSelect
            languageId={language.id}
            value={compareWithLanguageId}
            onChange={onCompareWithChange}
          />
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8" onClick={onClear} disabled={!canClear}>
              <Trash2 aria-hidden />
              <span className="sr-only">Clear conversation</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Clear conversation</TooltipContent>
        </Tooltip>
      </div>
    </SheetHeader>
  );
}
