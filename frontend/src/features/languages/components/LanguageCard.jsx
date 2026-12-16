import { Link } from 'react-router-dom';
import { useTheme } from '@/app/ThemeProvider';
import { ScoreMeter } from '@/components/common/ScoreMeter';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { OverallScore } from '@/features/evaluation/components/OverallScore';
import { formatPercent } from '@/lib/format';
import { routes } from '@/lib/routes';
import { trackThemeStyle } from '@/lib/trackTheme';
import { LEARNING_STATUS_LABELS } from '../constants';
import { NextTopicButton } from './NextTopicButton';

// One learning track on the dashboard. Every track renders the same card, so all are equally prominent.
export function LanguageCard({ language }) {
  const { theme } = useTheme();
  return (
    <Card className="border-t-4 border-t-track" style={trackThemeStyle(language.color, theme)}>
      <CardHeader>
        <CardTitle className="text-xl">{language.track_name}</CardTitle>
        <CardDescription>{language.tagline}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <ScoreMeter
          label="Progress"
          score={language.progress_percent}
          hint={`${language.completed_topics} of ${language.total_topics} topics completed · ${language.module_count} modules`}
        />
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-muted-foreground">Status</dt>
            <dd>
              <StatusBadge tone={language.learning_status === 'completed' ? 'success' : 'info'}>
                {LEARNING_STATUS_LABELS[language.learning_status]}
              </StatusBadge>
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Assessments</dt>
            <dd className="tabular-nums">{formatPercent(language.assessment_score)}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-muted-foreground">Current module</dt>
            <dd>{language.current_module ?? '—'}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-muted-foreground">Overall evaluation</dt>
            <dd>
              <OverallScore evaluation={language.evaluation} size="small" />
            </dd>
          </div>
        </dl>
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <NextTopicButton languageId={language.id} nextTopic={language.next_topic} />
        <Button asChild variant="outline">
          <Link to={routes.track(language.id)}>Open roadmap</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
