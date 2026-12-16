import { useParams } from 'react-router-dom';
import { QueryState } from '@/components/common/QueryState';
import { PageHeader } from '@/components/layout/PageHeader';
import { EvaluationPanel } from '@/features/evaluation/components/EvaluationPanel';
import { ReadinessSummary } from '@/features/evaluation/components/ReadinessSummary';
import { WeakConceptsCard } from '@/features/evaluation/components/WeakConceptsCard';
import { AwaitingInterviewsCard } from '@/features/interviews/components/AwaitingInterviewsCard';
import { RecentInterviewsCard } from '@/features/interviews/components/RecentInterviewsCard';
import { routes } from '@/lib/routes';
import { getLastTopic } from '@/lib/storage';
import { Roadmap } from '../components/Roadmap';
import { TrackProgressCard } from '../components/TrackProgressCard';
import { useLanguage } from '../hooks';
import { flattenTopics } from '../utils';

const findTopic = (modules, topicId) => flattenTopics(modules).find((topic) => topic.topic_id === topicId);

export function TrackPage() {
  const { languageId } = useParams();
  const languageQuery = useLanguage(languageId);
  const language = languageQuery.data;

  return (
    <>
      <QueryState query={languageQuery} loadingLabel="Loading track…" />
      {language && (
        <>
          <PageHeader
            title={language.track_name}
            description={language.description}
            breadcrumbs={[{ label: 'Dashboard', to: routes.dashboard() }]}
          />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <TrackProgressCard
                language={language}
                lastVisitedTopic={findTopic(language.modules, getLastTopic(languageId))}
              />
              <EvaluationPanel evaluation={language.evaluation} />
            </div>
            <div className="space-y-6">
              <ReadinessSummary readiness={language.readiness} />
              <AwaitingInterviewsCard languageId={languageId} topics={language.awaiting_interviews} />
              <WeakConceptsCard languageId={languageId} concepts={language.needs_improvement} />
              <RecentInterviewsCard languageId={languageId} interviews={language.recent_interviews} />
            </div>
          </div>
          <section className="mt-8 space-y-3" aria-labelledby="roadmap-heading">
            <h2 id="roadmap-heading" className="text-xl font-semibold">
              Roadmap
            </h2>
            <Roadmap
              languageId={languageId}
              modules={language.modules}
              nextTopicId={language.next_topic?.topic_id}
            />
          </section>
        </>
      )}
    </>
  );
}
