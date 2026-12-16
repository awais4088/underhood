import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { QueryState } from '@/components/common/QueryState';
import { MentorPanel } from '@/features/mentor/components/MentorPanel';
import { saveLastTopic } from '@/lib/storage';
import { LockedTopicNotice } from '../components/LockedTopicNotice';
import { SubtopicList } from '../components/SubtopicList';
import { TopicHeader } from '../components/TopicHeader';
import { TopicNavigation } from '../components/TopicNavigation';
import { TopicTabs } from '../components/TopicTabs';
import { useTopic } from '../hooks';

export function TopicPage() {
  const { languageId, topicId } = useParams();
  const topicQuery = useTopic(languageId, topicId);
  const topic = topicQuery.data;

  useEffect(() => {
    if (topic) saveLastTopic(languageId, topicId);
  }, [topic, languageId, topicId]);

  return (
    <>
      <QueryState query={topicQuery} loadingLabel="Loading topic…" />
      {topic && (
        <>
          <TopicHeader languageId={languageId} topic={topic} />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
              <SubtopicList subtopics={topic.concept.subtopics} />
              {topic.concept.unlocked ? (
                <TopicTabs languageId={languageId} concept={topic.concept} />
              ) : (
                <LockedTopicNotice languageId={languageId} previousTopic={topic.previous_topic} />
              )}
            </div>
            <aside className="lg:sticky lg:top-20 lg:self-start">
              <MentorPanel key={`${languageId}:${topicId}`} languageId={languageId} topicId={topicId} />
            </aside>
          </div>
          <TopicNavigation
            languageId={languageId}
            previousTopic={topic.previous_topic}
            nextTopic={topic.next_topic}
          />
        </>
      )}
    </>
  );
}
