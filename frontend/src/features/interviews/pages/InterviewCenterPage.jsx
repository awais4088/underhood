import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { QueryState } from '@/components/common/QueryState';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/features/languages/hooks';
import { findTopicModule, flattenTopics } from '@/features/languages/utils';
import { routes } from '@/lib/routes';
import { InterviewHistoryFilter } from '../components/InterviewHistoryFilter';
import { InterviewHistoryTable } from '../components/InterviewHistoryTable';
import { InterviewStartStatus } from '../components/InterviewStartStatus';
import { InterviewTopicPicker } from '../components/InterviewTopicPicker';
import { useInterviews } from '../hooks';

// Interviews of a track: start one on completed topics, and the history of all interviews.
export function InterviewCenterPage() {
  const { languageId } = useParams();
  const [topicFilter, setTopicFilter] = useState(null);
  const languageQuery = useLanguage(languageId);
  const interviewsQuery = useInterviews(languageId, { topicId: topicFilter ?? undefined });

  const language = languageQuery.data;
  const completedTopics = language
    ? flattenTopics(language.modules)
        .filter((topic) => topic.assessment_passed)
        .map((topic) => ({
          ...topic,
          module_title: findTopicModule(language.modules, topic.topic_id)?.module.title,
        }))
    : [];
  const hasHistory = topicFilter !== null || interviewsQuery.data?.length > 0;

  return (
    <>
      <PageHeader
        title="Interviews"
        description="Mock technical interviews on topics you've completed. Only finished interviews are scored."
        breadcrumbs={[{ label: language?.name ?? languageId, to: routes.track(languageId) }]}
      />
      <QueryState query={languageQuery} loadingLabel="Loading topics…" />
      {language && (
        <div className="max-w-4xl space-y-6">
          <InterviewTopicPicker language={language} completedTopics={completedTopics} />
          <InterviewStartStatus languageId={languageId} />
          {hasHistory && (
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                <CardTitle>History</CardTitle>
                <InterviewHistoryFilter
                  topics={completedTopics}
                  value={topicFilter}
                  onChange={setTopicFilter}
                />
              </CardHeader>
              <CardContent>
                <QueryState query={interviewsQuery} loadingLabel="Loading history…" />
                {interviewsQuery.data && (
                  <InterviewHistoryTable languageId={languageId} interviews={interviewsQuery.data} />
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </>
  );
}
