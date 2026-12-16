import { useParams } from 'react-router-dom';
import { QueryState } from '@/components/common/QueryState';
import { PageHeader } from '@/components/layout/PageHeader';
import { EvaluationPanel } from '@/features/evaluation/components/EvaluationPanel';
import { getLastTopic } from '@/lib/storage';
import { ContinueLearningCard } from '../components/ContinueLearningCard';
import { ModuleGrid } from '../components/ModuleGrid';
import { TrackActivity } from '../components/TrackActivity';
import { TrackStats } from '../components/TrackStats';
import { useLanguage } from '../hooks';
import { flattenTopics } from '../utils';

const findTopic = (modules, topicId) => flattenTopics(modules).find((topic) => topic.topic_id === topicId);

// Track overview. The full curriculum is in the sidebar (TrackLayout); this page answers "where am I
// and what next": the next topic, stats, the evaluation, interview activity and the modules.
export function TrackPage() {
  const { languageId } = useParams();
  const languageQuery = useLanguage(languageId);
  const language = languageQuery.data;

  return (
    <>
      <QueryState query={languageQuery} loadingLabel="Loading track…" />
      {language && (
        <div className="space-y-6">
          <PageHeader title={language.track_name} description={language.tagline} className="mb-0" />
          <ContinueLearningCard
            language={language}
            lastVisitedTopic={findTopic(language.modules, getLastTopic(languageId))}
          />
          <TrackStats language={language} />
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <EvaluationPanel evaluation={language.evaluation} />
            </div>
            <TrackActivity language={language} />
          </div>
          <ModuleGrid languageId={languageId} modules={language.modules} />
        </div>
      )}
    </>
  );
}
