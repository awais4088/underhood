import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/layout/PageHeader';
import { ConceptScoreBadges } from '@/features/evaluation/components/ConceptScoreBadges';
import { MasteryStatusBadge } from '@/features/evaluation/components/MasteryStatusBadge';
import { moduleCategoryLabel } from '@/features/languages/utils';
import { routes } from '@/lib/routes';
import { LEVEL_LABELS } from '../constants';
import { CrossLanguageTopicLinks } from './CrossLanguageTopicLinks';

// Title, breadcrumbs, badges and cross-language links of a topic. `topic` is the topic detail payload.
export function TopicHeader({ languageId, topic }) {
  const { concept } = topic;
  return (
    <PageHeader
      title={concept.title}
      description={concept.summary}
      breadcrumbs={[
        { label: 'Dashboard', to: routes.dashboard() },
        { label: topic.track_name, to: routes.track(languageId) },
      ]}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary">{concept.module_title}</Badge>
        <Badge variant="outline">{moduleCategoryLabel(topic.module_category)}</Badge>
        <Badge variant="outline">{LEVEL_LABELS[concept.level] ?? concept.level}</Badge>
        <MasteryStatusBadge status={concept.status} />
        <ConceptScoreBadges languageId={languageId} concept={concept} />
      </div>
      <CrossLanguageTopicLinks equivalents={topic.equivalents} />
    </PageHeader>
  );
}
