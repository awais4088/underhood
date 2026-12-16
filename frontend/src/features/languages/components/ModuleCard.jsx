import { Link } from 'react-router-dom';
import { CheckCircle2, Lock } from 'lucide-react';
import { routes } from '@/lib/routes';
import { cn } from '@/lib/utils';
import { useCurriculumTree } from '../hooks';
import { moduleEntryTopic } from '../utils';

const CARD_CLASS =
  'group flex h-full w-full items-start gap-2.5 rounded-lg border bg-card px-3 py-2 text-left text-sm shadow-xs transition-colors outline-none hover:border-track/50 hover:bg-track/5 focus-visible:ring-2 focus-visible:ring-ring';

// A module on the track overview. An open module links to the topic to continue with; a locked one
// shows its place in the curriculum sidebar (with what it requires).
export function ModuleCard({ languageId, module, position }) {
  const { revealModule } = useCurriculumTree();
  const passedCount = module.topics.filter((topic) => topic.assessment_passed).length;
  const isComplete = passedCount === module.topics.length;
  const entryTopic = moduleEntryTopic(module);

  const content = (
    <>
      <span
        className={cn(
          'flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums',
          module.unlocked ? 'bg-track/15 text-track-ink' : 'bg-muted text-muted-foreground',
        )}
      >
        {position}
      </span>
      <span className="min-w-0 flex-1 space-y-0.5">
        <span
          className={cn('line-clamp-2 leading-snug font-medium', !module.unlocked && 'text-muted-foreground')}
        >
          {module.title}
        </span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
          {isComplete && <CheckCircle2 className="size-3.5 text-success" aria-hidden />}
          {!module.unlocked && <Lock className="size-3.5" aria-hidden />}
          {!module.unlocked && 'Locked · '}
          {passedCount}/{module.topics.length} topics passed
        </span>
      </span>
    </>
  );

  if (module.unlocked && entryTopic) {
    return (
      <Link to={routes.topic(languageId, entryTopic.topic_id)} className={CARD_CLASS}>
        {content}
      </Link>
    );
  }
  return (
    <button
      type="button"
      className={CARD_CLASS}
      onClick={() => revealModule(module.id)}
      aria-label={`${module.title}: locked. Show in the curriculum`}
    >
      {content}
    </button>
  );
}
