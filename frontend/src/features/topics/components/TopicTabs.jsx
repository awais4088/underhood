import { useSearchParams } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TopicAssessmentPanel } from '@/features/assessments/components/TopicAssessmentPanel';
import { PracticePanel } from '@/features/challenges/components/PracticePanel';
import { TopicInterviewPanel } from '@/features/interviews/components/TopicInterviewPanel';
import { TOPIC_TABS } from '../constants';
import { LessonTab } from './LessonTab';

// Lesson, practice, assessment and interview tabs of an unlocked topic. The open tab is kept in
// the URL (?tab=), so links can open a specific tab (routes.topic(..., { tab })).
export function TopicTabs({ languageId, concept }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') ?? TOPIC_TABS.LESSON;

  return (
    <Tabs value={activeTab} onValueChange={(tab) => setSearchParams({ tab }, { replace: true })}>
      <TabsList>
        <TabsTrigger value={TOPIC_TABS.LESSON}>Lesson</TabsTrigger>
        <TabsTrigger value={TOPIC_TABS.PRACTICE}>Practice</TabsTrigger>
        <TabsTrigger value={TOPIC_TABS.ASSESSMENT}>Assessment</TabsTrigger>
        <TabsTrigger value={TOPIC_TABS.INTERVIEW}>Interview</TabsTrigger>
      </TabsList>
      <TabsContent value={TOPIC_TABS.LESSON} className="pt-4">
        <LessonTab languageId={languageId} concept={concept} />
      </TabsContent>
      <TabsContent value={TOPIC_TABS.PRACTICE} className="pt-4">
        <PracticePanel languageId={languageId} topicId={concept.topic_id} />
      </TabsContent>
      <TabsContent value={TOPIC_TABS.ASSESSMENT} className="pt-4">
        <TopicAssessmentPanel languageId={languageId} concept={concept} />
      </TabsContent>
      <TabsContent value={TOPIC_TABS.INTERVIEW} className="pt-4">
        <TopicInterviewPanel languageId={languageId} concept={concept} />
      </TabsContent>
    </Tabs>
  );
}
