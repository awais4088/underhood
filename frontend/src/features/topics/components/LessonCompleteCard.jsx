import { Link } from 'react-router-dom';
import { ArrowRight, BookCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { routes } from '@/lib/routes';
import { TOPIC_TABS } from '../constants';
import { useSetTopicLearned } from '../hooks';

// End of the lesson: mark it as learned, then go on to the assessment that completes the topic.
export function LessonCompleteCard({ languageId, concept }) {
  const setTopicLearned = useSetTopicLearned(languageId, concept.topic_id);

  function toggleLearned() {
    setTopicLearned.mutate(!concept.learned, {
      onError: (error) => toast.error('Could not update the topic', { description: error.message }),
    });
  }

  return (
    <section
      aria-label="Finish the lesson"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-l-4 border-l-track bg-card p-4"
    >
      <div className="space-y-0.5">
        <p className="font-semibold">
          {concept.learned ? 'Lesson marked as learned' : 'You reached the end of the lesson'}
        </p>
        <p className="text-sm text-muted-foreground">
          {concept.assessment_passed
            ? 'You already passed the assessment for this topic.'
            : 'Next step: pass the assessment to complete the topic and open the next one.'}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {concept.learned ? (
          <>
            <Button variant="ghost" onClick={toggleLearned} disabled={setTopicLearned.isPending}>
              Undo “learned”
            </Button>
            {!concept.assessment_passed && (
              <Button asChild className="bg-track text-track-foreground hover:bg-track/90">
                <Link to={routes.topic(languageId, concept.topic_id, { tab: TOPIC_TABS.ASSESSMENT })}>
                  Go to the assessment <ArrowRight aria-hidden />
                </Link>
              </Button>
            )}
          </>
        ) : (
          <Button
            size="lg"
            onClick={toggleLearned}
            disabled={setTopicLearned.isPending}
            className="bg-track text-track-foreground hover:bg-track/90"
          >
            <BookCheck aria-hidden /> Mark as learned
          </Button>
        )}
      </div>
    </section>
  );
}
