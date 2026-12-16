import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { MasteryStatusBadge } from '@/features/evaluation/components/MasteryStatusBadge';
import { topicDisplayStatus } from '@/features/evaluation/utils';
import { useCurriculumTree, useLanguageSummary } from '@/features/languages/hooks';
import { moduleCategoryLabel } from '@/features/languages/utils';
import { routes } from '@/lib/routes';
import { LEVEL_LABELS } from '../constants';
import { CrossLanguageTopicLinks } from './CrossLanguageTopicLinks';
import { SubtopicList } from './SubtopicList';

// Compact title block of a topic: breadcrumb (track › module), title, summary, one status badge, the
// level and category as plain text, and what it covers. Scores live in the topic path below.
// `topic` is the topic detail payload.
export function TopicHeader({ languageId, topic }) {
  const { concept } = topic;
  const { revealModule } = useCurriculumTree();
  const { data: language } = useLanguageSummary(languageId);

  return (
    <header className="space-y-3">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
      >
        <Link to={routes.track(languageId)} className="hover:text-foreground hover:underline">
          {language?.name ?? topic.track_name}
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
        <MasteryStatusBadge status={topicDisplayStatus(concept)} />
        <span className="text-muted-foreground">
          {LEVEL_LABELS[concept.level] ?? concept.level} · {moduleCategoryLabel(topic.module_category)}
        </span>
        <CrossLanguageTopicLinks equivalents={topic.equivalents} />
      </div>
      <SubtopicList subtopics={concept.subtopics} />
    </header>
  );
}
