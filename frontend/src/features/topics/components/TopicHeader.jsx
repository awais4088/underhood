import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { ConceptScoreBadges } from '@/features/evaluation/components/ConceptScoreBadges';
import { MasteryStatusBadge } from '@/features/evaluation/components/MasteryStatusBadge';
import { useCurriculumTree } from '@/features/languages/hooks';
import { moduleCategoryLabel } from '@/features/languages/utils';
import { routes } from '@/lib/routes';
import { LEVEL_LABELS } from '../constants';
import { CrossLanguageTopicLinks } from './CrossLanguageTopicLinks';
import { SubtopicList } from './SubtopicList';

const hasAnyScore = (concept) =>
  [concept.assessment, concept.interview, concept.coding].some((category) => category.score !== null);

// Compact title block of a topic: breadcrumb (track › module), title, summary, status and what it covers.
// Scores appear once there are any. `topic` is the topic detail payload.
export function TopicHeader({ languageId, topic }) {
  const { concept } = topic;
  const { revealModule } = useCurriculumTree();

  return (
    <header className="space-y-3">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
      >
        <Link to={routes.track(languageId)} className="hover:text-foreground hover:underline">
          {topic.track_name}
        </Link>
        <ChevronRight className="size-3.5" aria-hidden />
        <button
          type="button"
          onClick={() => revealModule(concept.module_id)}
          className="text-left hover:text-foreground hover:underline"
          title="Show this module in the curriculum"
        >
          {concept.module_title}
        </button>
      </nav>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">{concept.title}</h1>
        {concept.summary && <p className="max-w-3xl text-muted-foreground">{concept.summary}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <MasteryStatusBadge status={concept.status} />
        <span className="text-muted-foreground">
          {LEVEL_LABELS[concept.level] ?? concept.level} · {moduleCategoryLabel(topic.module_category)}
        </span>
        {hasAnyScore(concept) && (
          <span className="flex flex-wrap gap-1.5">
            <ConceptScoreBadges languageId={languageId} concept={concept} />
          </span>
        )}
        <CrossLanguageTopicLinks equivalents={topic.equivalents} />
      </div>
      <SubtopicList subtopics={concept.subtopics} />
    </header>
  );
}
