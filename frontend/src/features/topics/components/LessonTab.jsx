import { BookCheck, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { Markdown } from '@/components/common/Markdown';
import { QueryState } from '@/components/common/QueryState';
import { Button } from '@/components/ui/button';
import { useLesson, useRegenerateLesson, useSetTopicLearned } from '../hooks';

export function LessonTab({ languageId, concept }) {
  const lessonQuery = useLesson(languageId, concept.topic_id);
  const regenerateLesson = useRegenerateLesson(languageId, concept.topic_id);
  const setTopicLearned = useSetTopicLearned(languageId, concept.topic_id);
  const lesson = lessonQuery.data;

  function toggleLearned() {
    setTopicLearned.mutate(!concept.learned, {
      onError: (error) => toast.error('Could not update the topic', { description: error.message }),
    });
  }

  return (
    <div className="space-y-4">
      <QueryState query={lessonQuery} loadingLabel="Writing the lesson…" isAiWork />
      {regenerateLesson.isPending && <AiWorkingNotice label="Rewriting the lesson…" />}
      <ErrorBanner error={regenerateLesson.error} />
      {lesson && !regenerateLesson.isPending && (
        <>
          <Markdown>{lesson.content}</Markdown>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
            <Button
              variant={concept.learned ? 'outline' : 'default'}
              onClick={toggleLearned}
              disabled={setTopicLearned.isPending}
            >
              <BookCheck /> {concept.learned ? 'Marked as learned (undo)' : 'Mark as learned'}
            </Button>
            {lesson.source === 'ai' && (
              <Button variant="ghost" onClick={() => regenerateLesson.mutate()}>
                <RefreshCw /> Regenerate lesson
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
