import { useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { QueryState } from '@/components/common/QueryState';
import { NotInPathState } from '@/features/paths/components/NotInPathState';
import { NOT_IN_PATH } from '@/features/paths/constants';
import { routes } from '@/lib/routes';
import { saveLastTopic } from '@/lib/storage';
import { TopicHeader } from '../components/TopicHeader';
import { TopicLockedState } from '../components/TopicLockedState';
import { TopicNavigation } from '../components/TopicNavigation';
import { TopicPath } from '../components/TopicPath';
import { TopicTabs } from '../components/TopicTabs';
import { useTopic, useTopicTab } from '../hooks';

// A topic: header, the topic path (steps and the next action), then the lesson/quiz/practice/interview
// tabs, then links to the previous and next topic. A locked topic is fully locked: below the header it
// only says which topic to complete first (TopicLockedState), whatever ?tab= asks for, and its lesson is
// never fetched. The mentor and the curriculum live in the track layout.
export function TopicPage() {
  const { languageId, topicId } = useParams();
  const topicQuery = useTopic(languageId, topicId);
  const topic = topicQuery.data;
  const [activeTab, setActiveTab] = useTopicTab();
  const tabsRef = useRef(null);

  useEffect(() => {
    if (topic) saveLastTopic(languageId, topicId);
  }, [topic, languageId, topicId]);

  // Opens a tab; `scroll` also brings the tab content into view (e.g. "Start reading").
  function openTab(tab, { scroll = false } = {}) {
    setActiveTab(tab);
    if (scroll) requestAnimationFrame(() => tabsRef.current?.scrollIntoView({ behavior: 'smooth' }));
  }

  if (topicQuery.error?.code === NOT_IN_PATH) return <NotInPathState languageId={languageId} />;

  return (
    <>
      <QueryState
        query={topicQuery}
        loadingLabel="Loading topic…"
        notFound={{
          message: "This topic doesn't exist.",
          backTo: routes.track(languageId),
          backLabel: 'Back to the track',
        }}
      />
      {topic && (
        <div className="space-y-4">
          <TopicHeader languageId={languageId} topic={topic} />
          {topic.concept.unlocked ? (
            <>
              <TopicPath languageId={languageId} topic={topic} activeTab={activeTab} onOpenTab={openTab} />
              <div ref={tabsRef} className="scroll-mt-14">
                <TopicTabs
                  languageId={languageId}
                  concept={topic.concept}
                  activeTab={activeTab}
                  onOpenTab={openTab}
                />
              </div>
            </>
          ) : (
            <TopicLockedState languageId={languageId} concept={topic.concept} />
          )}
          <TopicNavigation
            languageId={languageId}
            previousTopic={topic.previous_topic}
            nextTopic={topic.next_topic}
          />
        </div>
      )}
    </>
  );
}
