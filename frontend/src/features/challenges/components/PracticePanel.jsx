import { useState } from 'react';
import { Code2, Plus } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorBanner } from '@/components/common/ErrorBanner';
import { AiWorkingNotice } from '@/components/common/LoadingState';
import { QueryState } from '@/components/common/QueryState';
import { Button } from '@/components/ui/button';
import { useLanguageSummary } from '@/features/languages/hooks';
import { ATTEMPT_STATUS } from '@/lib/constants';
import { useStartChallenge, useTopicChallenges } from '../hooks';
import { ChallengeHistory } from './ChallengeHistory';
import { ChallengeWorkspace } from './ChallengeWorkspace';

// Practice tab of a topic: generate coding challenges, solve them, and revisit old ones.
export function PracticePanel({ languageId, topicId }) {
  const challengesQuery = useTopicChallenges(languageId, topicId);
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
    <Button onClick={createChallenge} disabled={startChallenge.isPending}>
      <Plus /> New challenge
    </Button>
  );

  return (
    <div className="space-y-4">
      <QueryState query={challengesQuery} loadingLabel="Loading challenges…" />
      {startChallenge.isPending && <AiWorkingNotice label="Creating a coding challenge…" />}
      <ErrorBanner error={startChallenge.error} />
      {challengesQuery.data && !selectedChallenge && !startChallenge.isPending && (
        <EmptyState
          icon={Code2}
          title="No coding challenges yet"
          description="Get a challenge that practices this topic. Tests run in your browser, and the score counts toward your coding performance."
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
