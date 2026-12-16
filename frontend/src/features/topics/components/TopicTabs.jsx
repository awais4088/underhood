import { Lock } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TopicAssessmentPanel } from '@/features/assessments/components/TopicAssessmentPanel';
import { PracticePanel } from '@/features/challenges/components/PracticePanel';
import { TopicInterviewPanel } from '@/features/interviews/components/TopicInterviewPanel';
import { TOPIC_TABS } from '../constants';
import { hasPractice } from '../utils';
import { LessonTab } from './LessonTab';

function TabLabel({ label, isLocked }) {
  return (
    <>
      {label}
      {isLocked && (
        <>
          <Lock className="size-3 text-muted-foreground" aria-hidden />
          <span className="sr-only"> (locked)</span>
        </>
      )}
    </>
  );
}

// Lesson, quiz, practice (hands-on topics only; a practice link to a conceptual topic explains why there
// is none) and interview tabs, in the order of the learning loop. The lesson is always
// open; the other tabs show a lock while they can't be used yet and explain why inside. The open tab is
// kept in the URL (useTopicTab). The tab bar sticks below the app header while scrolling.
export function TopicTabs({ languageId, concept, activeTab, onOpenTab }) {
  const isQuizLocked = !concept.unlocked;
  return (
    <Tabs value={activeTab} onValueChange={onOpenTab}>
      <div className="sticky top-14 z-20 -mx-4 overflow-x-auto border-b bg-background/95 px-4 py-2 backdrop-blur md:-mx-8 md:px-8">
        <TabsList>
          <TabsTrigger value={TOPIC_TABS.LESSON}>Lesson</TabsTrigger>
          <TabsTrigger value={TOPIC_TABS.QUIZ}>
            <TabLabel label="Quiz" isLocked={isQuizLocked} />
          </TabsTrigger>
          {hasPractice(concept) && (
            <TabsTrigger value={TOPIC_TABS.PRACTICE}>
              <TabLabel label="Practice" isLocked={isQuizLocked} />
            </TabsTrigger>
          )}
          <TabsTrigger value={TOPIC_TABS.INTERVIEW}>
            <TabLabel label="Interview" isLocked={!concept.assessment_passed} />
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value={TOPIC_TABS.LESSON} className="pt-6">
        <LessonTab languageId={languageId} concept={concept} onOpenTab={onOpenTab} />
      </TabsContent>
      <TabsContent value={TOPIC_TABS.QUIZ} className="pt-6">
        <TopicAssessmentPanel languageId={languageId} concept={concept} />
      </TabsContent>
      <TabsContent value={TOPIC_TABS.PRACTICE} className="pt-6">
        <PracticePanel languageId={languageId} concept={concept} />
      </TabsContent>
      <TabsContent value={TOPIC_TABS.INTERVIEW} className="pt-6">
        <TopicInterviewPanel languageId={languageId} concept={concept} onOpenTab={onOpenTab} />
      </TabsContent>
    </Tabs>
  );
}
