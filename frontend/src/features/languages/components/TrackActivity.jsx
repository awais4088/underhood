import { MessagesSquare } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { WeakConceptsCard } from '@/features/evaluation/components/WeakConceptsCard';
import { AwaitingInterviewsCard } from '@/features/interviews/components/AwaitingInterviewsCard';
import { RecentInterviewsCard } from '@/features/interviews/components/RecentInterviewsCard';

// Interviews to take, topics to improve and recent interviews. Before any of these exist, one note
// explains how they start to appear instead of three empty cards.
export function TrackActivity({ language }) {
  const hasActivity =
    language.awaiting_interviews.length > 0 ||
    language.needs_improvement.length > 0 ||
    language.recent_interviews.length > 0;

  if (!hasActivity) {
    return (
      <EmptyState
        icon={MessagesSquare}
        title="No interviews yet"
        description="Pass a topic's assessment to practice a mock interview on it. Topics to interview on, topics that need work and your recent interviews will show up here."
        className="h-full justify-center"
      />
    );
  }

  return (
    <div className="space-y-4">
      <AwaitingInterviewsCard languageId={language.id} topics={language.awaiting_interviews} />
      <WeakConceptsCard languageId={language.id} concepts={language.needs_improvement} />
      <RecentInterviewsCard languageId={language.id} interviews={language.recent_interviews} />
    </div>
  );
}
