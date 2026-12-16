import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { QueryState } from '@/components/common/QueryState';
import { saveLastTopic } from '@/lib/storage';
import { LockedTopicNotice } from '../components/LockedTopicNotice';
import { TopicHeader } from '../components/TopicHeader';
import { TopicNavigation } from '../components/TopicNavigation';
import { TopicTabs } from '../components/TopicTabs';
import { useTopic } from '../hooks';

// A topic: header, then the lesson/practice/assessment/interview tabs (or why it's locked), then links
// to the previous and next topic. The mentor and the curriculum live in the track layout.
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
        <div className="space-y-4">
          <TopicHeader languageId={languageId} topic={topic} />
          {topic.concept.unlocked ? (
            <TopicTabs languageId={languageId} concept={topic.concept} />
          ) : (
            <LockedTopicNotice languageId={languageId} concept={topic.concept} />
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
