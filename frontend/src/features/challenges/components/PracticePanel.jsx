import { useState } from 'react';
import { Code2, Lock, Plus } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { QueryState } from '@/components/common/QueryState';
import { useLanguageSummary } from '@/features/languages/hooks';
import { AiButton } from '@/features/system/components/AiButton';
import { QuizLockedNote } from '@/features/topics/components/QuizLockedNote';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { useStartChallenge, useTopicChallenges } from '../hooks';
import { ChallengeHistory } from './ChallengeHistory';
import { ChallengeWorkspace } from './ChallengeWorkspace';

// Practice tab of a topic (optional, scored): generate coding challenges, solve them, and revisit old
// ones. Opens together with the topic's quiz.
export function PracticePanel({ languageId, concept }) {
  const topicId = concept.topic_id;
  const challengesQuery = useTopicChallenges(languageId, concept.unlocked ? topicId : undefined);
  const startChallenge = useStartChallenge(languageId, topicId);
  const { data: language } = useLanguageSummary(languageId);
  const [selectedChallengeId, setSelectedChallengeId] = useState(null);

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
      <Plus aria-hidden /> New challenge
    </AiButton>
  );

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
      {startChallenge.isPending && <AiWorkingNotice label="Creating a coding challenge…" />}
      <ErrorBanner error={startChallenge.error} title="Couldn't create a challenge" />
      {challengesQuery.data && !selectedChallenge && !startChallenge.isPending && (
        <EmptyState
          icon={Code2}
          title="Practice with a coding challenge"
          description="Optional. You get a small problem on this topic; its tests run in your browser, and the result counts toward your Coding score."
          action={newChallengeButton}
        />
      )}
      {selectedChallenge && language && (
        <>
          <div className="flex justify-end">{newChallengeButton}</div>
          <ChallengeWorkspace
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
