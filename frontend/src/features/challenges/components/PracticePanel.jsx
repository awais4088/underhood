import { useState } from 'react';
import { BookOpen, Code2, Lock, Plus } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { QueryState } from '@/components/common/QueryState';
import { useLanguageSummary } from '@/features/languages/hooks';
import { AiButton } from '@/features/system/components/AiButton';
import { QuizLockedNote } from '@/features/topics/components/QuizLockedNote';
import { hasPractice } from '@/features/topics/utils';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { useStartChallenge, useTopicChallenges } from '../hooks';
import { practiceText, topicPracticeFormat } from '../utils';
import { ChallengeHistory } from './ChallengeHistory';
import { PracticeWorkspace } from './PracticeWorkspace';

// Practice tab of a topic (optional, scored): generate exercises in the topic's practice format (coding or
// SQL challenges, or AI-reviewed tasks), solve them, and revisit old ones. Opens together with the
// topic's quiz; conceptual topics have no practice.
export function PracticePanel({ languageId, concept }) {
  const topicId = concept.topic_id;
  const isHandsOn = hasPractice(concept);
  const challengesQuery = useTopicChallenges(languageId, concept.unlocked && isHandsOn ? topicId : undefined);
  const startChallenge = useStartChallenge(languageId, topicId);
  const { data: language } = useLanguageSummary(languageId);
  const [selectedChallengeId, setSelectedChallengeId] = useState(null);
  const text = practiceText(topicPracticeFormat(concept, language));

  const challenges = challengesQuery.data ?? [];
  const selectedChallenge =
    challenges.find((challenge) => challenge.id === selectedChallengeId) ??
    challenges.find((challenge) => challenge.status === ATTEMPT_STATUS.IN_PROGRESS) ??
    challenges[0];

  function createChallenge() {
    startChallenge.mutate(undefined, { onSuccess: (challenge) => setSelectedChallengeId(challenge.id) });
  }

  const newChallengeButton = (
    <AiButton variant="outline" onClick={createChallenge} disabled={startChallenge.isPending}>
      <Plus aria-hidden /> {text.newButton}
    </AiButton>
  );

  if (!isHandsOn) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No practice for this topic"
        description="This topic is conceptual: its quiz and interviews check your understanding in plain words, without coding."
      />
    );
  }

  if (!concept.unlocked) {
    return (
      <div className="space-y-2 rounded-lg border border-dashed p-6">
        <p className="flex items-center gap-2 font-medium">
          <Lock className="size-4 text-muted-foreground" aria-hidden /> Practice locked
        </p>
        <QuizLockedNote languageId={languageId} concept={concept} what="Practice" showIcon={false} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <QueryState query={challengesQuery} loadingLabel="Loading challenges…" />
      {startChallenge.isPending && <AiWorkingNotice label={text.creating} />}
      <ErrorBanner error={startChallenge.error} title="Couldn't create a challenge" />
      {challengesQuery.data && !selectedChallenge && !startChallenge.isPending && (
        <EmptyState
          icon={Code2}
          title={text.emptyTitle}
          description={text.emptyDescription}
          action={newChallengeButton}
        />
      )}
      {selectedChallenge && language && (
        <>
          <div className="flex justify-end">{newChallengeButton}</div>
          <PracticeWorkspace
            key={selectedChallenge.id}
            challenge={selectedChallenge}
            editor={language.editor}
          />
          <ChallengeHistory
            challenges={challenges}
            selectedChallengeId={selectedChallenge.id}
            onSelect={setSelectedChallengeId}
          />
        </>
      )}
    </div>
  );
}
