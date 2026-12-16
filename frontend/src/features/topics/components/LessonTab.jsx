import { RefreshCw } from 'lucide-react';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { QueryState } from '@/components/common/QueryState';
import { Button } from '@/components/ui/button';
import { useLesson, useRegenerateLesson } from '../hooks';
import { LessonReader } from './LessonReader';

export function LessonTab({ languageId, concept }) {
  const lessonQuery = useLesson(languageId, concept.topic_id);
  const regenerateLesson = useRegenerateLesson(languageId, concept.topic_id);
  const lesson = lessonQuery.data;

  return (
    <div className="space-y-4">
      <QueryState query={lessonQuery} loadingLabel="Writing the lesson…" isAiWork />
      {regenerateLesson.isPending && <AiWorkingNotice label="Rewriting the lesson…" />}
      <ErrorBanner error={regenerateLesson.error} />
      {lesson && !regenerateLesson.isPending && (
        <>
          <LessonReader
            key={concept.topic_id}
            languageId={languageId}
            concept={concept}
            content={lesson.content}
          />
          {lesson.source === 'ai' && (
            <div className="flex justify-start">
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => regenerateLesson.mutate()}
              >
                <RefreshCw aria-hidden /> Rewrite this lesson
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
