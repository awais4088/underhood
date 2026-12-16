import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { QueryState } from '@/components/common/QueryState';
import { useLesson, useRegenerateLesson } from '../hooks';
import { LessonReader } from './LessonReader';
import { RewriteLessonDialog } from './RewriteLessonDialog';

// The lesson of an unlocked topic (the topic page shows TopicLockedState instead for a locked one, and
// the query stays off). The AI writes it the first time it is opened; an AI-written lesson can be
// rewritten after a confirmation.
export function LessonTab({ languageId, concept, onOpenTab }) {
  const lessonQuery = useLesson(languageId, concept.topic_id, { isUnlocked: concept.unlocked });
  const regenerateLesson = useRegenerateLesson(languageId, concept.topic_id);
  const lesson = lessonQuery.data;

  return (
    <div className="space-y-4">
      <QueryState
        query={lessonQuery}
        loadingLabel="Writing your lesson…"
        aiHint="First time only: it's saved for next time. Usually 10–60 s."
        isAiWork
      />
      {regenerateLesson.isPending && <AiWorkingNotice label="Rewriting the lesson…" />}
      <ErrorBanner error={regenerateLesson.error} title="Couldn't rewrite the lesson" />
      {lesson && !regenerateLesson.isPending && (
        <>
          <LessonReader
            key={concept.topic_id}
            languageId={languageId}
            concept={concept}
            content={lesson.content}
            onOpenTab={onOpenTab}
          />
          {lesson.source === 'ai' && <RewriteLessonDialog onConfirm={() => regenerateLesson.mutate()} />}
        </>
      )}
    </div>
  );
}
