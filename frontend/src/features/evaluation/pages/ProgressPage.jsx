import { useParams } from 'react-router-dom';
import { QueryState } from '@/components/common/QueryState';
import { PageHeader } from '@/components/layout/PageHeader';
import { useLanguage } from '@/features/languages/hooks';
import { InterviewStartStatus } from '@/features/interviews/components/InterviewStartStatus';
import { TopicScoreTrends } from '@/features/interviews/components/TopicScoreTrends';
import { useInterviews } from '@/features/interviews/hooks';
import { routes } from '@/lib/routes';
import { EvaluationPanel } from '../components/EvaluationPanel';
import { NeedsAttentionList } from '../components/NeedsAttentionList';
import { ProgressCounts } from '../components/ProgressCounts';
import { TrackScoreSummary } from '../components/TrackScoreSummary';

// Everything about how a track is going: counts, the track score (summary, then how it is calculated),
// topics that need attention and interview scores over time.
export function ProgressPage() {
  const { languageId } = useParams();
  const languageQuery = useLanguage(languageId);
  const interviewsQuery = useInterviews(languageId);
  const language = languageQuery.data;

  return (
    <>
      <QueryState query={languageQuery} loadingLabel="Loading progress…" />
      {language && (
        <div className="max-w-4xl space-y-8">
          <PageHeader
            title="Progress"
            description={`How your ${language.name} track is going, and how the track score is calculated.`}
            breadcrumbs={[{ label: language.name, to: routes.track(languageId) }]}
          >
            <ProgressCounts language={language} />
          </PageHeader>
          <TrackScoreSummary evaluation={language.evaluation} />
          <EvaluationPanel evaluation={language.evaluation} />
          <NeedsAttentionList language={language} />
          <InterviewStartStatus languageId={languageId} />
          <TopicScoreTrends
            interviews={interviewsQuery.data ?? []}
            readyMark={language.interview_ready_threshold}
          />
        </div>
      )}
    </>
  );
}
