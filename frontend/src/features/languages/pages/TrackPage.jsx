import { useParams } from 'react-router-dom';
import { QueryState } from '@/components/common/QueryState';
import { PageHeader } from '@/components/layout/PageHeader';
import { NeedsAttentionList } from '@/features/evaluation/components/NeedsAttentionList';
import { TrackScoreSummary } from '@/features/evaluation/components/TrackScoreSummary';
import { InterviewStartStatus } from '@/features/interviews/components/InterviewStartStatus';
import { HowItWorksSteps } from '@/features/onboarding/components/HowItWorksSteps';
import { PathHeaderCard } from '@/features/paths/components/PathHeaderCard';
import { isPersonalPath } from '@/features/paths/utils';
import { routes } from '@/lib/routes';
import { getLastTopic } from '@/lib/storage';
import { ContinueLearningCard } from '../components/ContinueLearningCard';
import { ModuleGrid } from '../components/ModuleGrid';
import { useLanguage } from '../hooks';
import { findTopic } from '../utils';

// Track overview: "where am I and what next". The next topic, the track score in plain words, what needs
// attention (hidden when nothing does) and the modules. With a personal path, the path card (why these
// topics, and its stages) takes the modules' place, right under the title. Before anything is done, the steps of a topic
// replace the score details. The full curriculum is in the sidebar; full details on the Progress page.
export function TrackPage() {
  const { languageId } = useParams();
  const languageQuery = useLanguage(languageId);
  const language = languageQuery.data;
  const isNew = language && language.completed_topics === 0 && language.learned_topics === 0;
  const hasPath = isPersonalPath(language);

  return (
    <>
      <QueryState query={languageQuery} loadingLabel="Loading track…" />
      {language && (
        <div className="space-y-8">
          <div className="space-y-4">
            <PageHeader title={language.name} description={language.tagline} />
            {hasPath && <PathHeaderCard language={language} />}
            <ContinueLearningCard
              language={language}
              lastVisitedTopic={findTopic(language.modules, getLastTopic(languageId))}
            />
          </div>
          {isNew && (
            <section aria-labelledby="track-steps-heading" className="space-y-3">
              <h2 id="track-steps-heading" className="text-lg font-semibold">
                How each topic works
              </h2>
              <HowItWorksSteps language={language} />
            </section>
          )}
          {!isNew && <TrackScoreSummary language={language} detailsTo={routes.progress(languageId)} />}
          <NeedsAttentionList language={language} limit={5} moreTo={routes.progress(languageId)} />
          <InterviewStartStatus languageId={languageId} />
          {!hasPath && <ModuleGrid languageId={languageId} modules={language.modules} />}
        </div>
      )}
    </>
  );
}
