import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTheme } from '@/app/ThemeProvider';
import { ScoreMeter } from '@/components/common/ScoreMeter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { TrackScoreLine } from '@/features/evaluation/components/TrackScoreLine';
import { routes } from '@/lib/routes';
import { trackThemeStyle } from '@/lib/trackTheme';

// One learning track on the home page: name, tagline, progress, the track score once there is one, and
// one button to start or continue. Every track renders the same card, so all are equally prominent.
export function LanguageCard({ language }) {
  const { theme } = useTheme();
  const { next_topic: nextTopic } = language;
  const hasStarted = language.completed_topics > 0 || language.learned_topics > 0;

  return (
    <Card className="border-t-4 border-t-track" style={trackThemeStyle(language.color, theme)}>
      <CardHeader>
        <CardTitle className="text-xl">
          <Link to={routes.track(language.id)} className="hover:underline">
            {language.name}
          </Link>
        </CardTitle>
        <CardDescription>{language.tagline}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-4">
        <ScoreMeter
          label="Progress"
          score={language.progress_percent}
          hint={`${language.completed_topics} of ${language.total_topics} topics complete`}
        />
        <TrackScoreLine evaluation={language.evaluation} />
      </CardContent>
      <CardFooter className="flex flex-wrap items-end justify-between gap-3">
        {nextTopic ? (
          <>
            <p className="min-w-0 flex-1 text-sm">
              <span className="block text-xs text-muted-foreground">
                {hasStarted ? 'Next topic' : 'First topic'}
              </span>
              <span className="line-clamp-2 font-medium">{nextTopic.title}</span>
            </p>
            <Button asChild className="bg-track text-track-foreground hover:bg-track/90">
              <Link to={routes.topic(language.id, nextTopic.topic_id)}>
                {hasStarted ? 'Continue' : `Start ${language.name}`} <ArrowRight aria-hidden />
              </Link>
            </Button>
          </>
        ) : (
          <Button asChild variant="outline">
            <Link to={routes.interviewCenter(language.id)}>Every topic complete: practice interviews</Link>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
