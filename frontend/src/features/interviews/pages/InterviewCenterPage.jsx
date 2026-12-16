import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { QueryState } from '@/components/common/QueryState';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { WeakConceptsCard } from '@/features/evaluation/components/WeakConceptsCard';
import { useLanguage } from '@/features/languages/hooks';
import { flattenTopics } from '@/features/languages/utils';
import { routes } from '@/lib/routes';
import { ConceptScoreTrends } from '../components/ConceptScoreTrends';
import { InterviewConceptPicker } from '../components/InterviewConceptPicker';
import { InterviewHistoryFilter } from '../components/InterviewHistoryFilter';
import { InterviewHistoryTable } from '../components/InterviewHistoryTable';
import { useInterviews } from '../hooks';

export function InterviewCenterPage() {
  const { languageId } = useParams();
  const [topicFilter, setTopicFilter] = useState(null);
  const languageQuery = useLanguage(languageId);
  const allInterviewsQuery = useInterviews(languageId);
  const filteredInterviewsQuery = useInterviews(languageId, { topicId: topicFilter ?? undefined });

  const language = languageQuery.data;
  const completedConcepts = flattenTopics(language?.modules ?? []).filter((topic) => topic.assessment_passed);

  return (
    <>
      <PageHeader
        title="Interview Center"
        description="Practice technical interviews on any concept you've completed. Only completed interviews are scored."
        breadcrumbs={[{ label: 'Overview', to: routes.track(languageId) }]}
      />
      <QueryState query={languageQuery} loadingLabel="Loading concepts…" />
      {language && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <InterviewConceptPicker languageId={languageId} completedConcepts={completedConcepts} />
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle>History</CardTitle>
                <InterviewHistoryFilter
                  concepts={completedConcepts}
                  value={topicFilter}
                  onChange={setTopicFilter}
                />
              </CardHeader>
              <CardContent>
                <QueryState query={filteredInterviewsQuery} loadingLabel="Loading history…" />
                {filteredInterviewsQuery.data && (
                  <InterviewHistoryTable languageId={languageId} interviews={filteredInterviewsQuery.data} />
                )}
              </CardContent>
            </Card>
          </div>
          <div className="space-y-6">
            <ConceptScoreTrends interviews={allInterviewsQuery.data ?? []} />
            <WeakConceptsCard languageId={languageId} concepts={language.needs_improvement} />
          </div>
        </div>
      )}
    </>
  );
}
