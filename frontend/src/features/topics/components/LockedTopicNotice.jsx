import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { useCurriculumTree, useLanguage } from '@/features/languages/hooks';
import { routes } from '@/lib/routes';
import { findUnlockBlocker } from '../utils';

const quoteList = (modules) => modules.map((module) => `“${module.title}”`).join(' and ');

function blockerDescription(blocker) {
  if (!blocker) return 'Pass the assessments of the topics before it to open it.';
  if (blocker.reason === 'topic' && blocker.topic) {
    return `Topics open one at a time. Pass the assessment of “${blocker.topic.title}” to open this one.`;
  }
  const waitsFor = blocker.missingModules.length
    ? `It opens once you complete ${quoteList(blocker.missingModules)}.`
    : 'Its module opens once the modules before it are complete.';
  return blocker.topic ? `${waitsFor} Your next step is “${blocker.topic.title}”.` : waitsFor;
}

// Shown instead of the tabs on a locked topic: what blocks it, and a link to the topic to pass next.
export function LockedTopicNotice({ languageId, concept }) {
  const { data: language } = useLanguage(languageId);
  const { revealModule } = useCurriculumTree();
  const blocker = language ? findUnlockBlocker(language.modules, concept.topic_id) : null;

  return (
    <EmptyState
      icon={Lock}
      title="This topic is locked"
      description={blockerDescription(blocker)}
      className="py-10"
      action={
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {blocker?.topic && (
            <Button asChild className="bg-track text-track-foreground hover:bg-track/90">
              <Link to={routes.topic(languageId, blocker.topic.topic_id)}>Go to {blocker.topic.title}</Link>
            </Button>
          )}
          <Button variant="outline" onClick={() => revealModule(concept.module_id)}>
            Show in the curriculum
          </Button>
        </div>
      }
    />
  );
}
