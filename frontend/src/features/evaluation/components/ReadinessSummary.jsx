import { TONE_TEXT_CLASSES } from '@/components/common/tones';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const READINESS_ITEMS = [
  { key: 'interview_ready', label: 'Interview ready', tone: 'success' },
  { key: 'interview_attempted', label: 'Interviewed, not ready yet', tone: 'warning' },
  { key: 'awaiting_interview', label: 'Awaiting an interview', tone: 'info' },
  { key: 'needs_improvement', label: 'Need improvement', tone: 'danger' },
];

export function ReadinessSummary({ readiness }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Interview readiness</CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-4">
        {READINESS_ITEMS.map((item) => (
          <div key={item.key}>
            <p className={cn('text-2xl font-semibold tabular-nums', TONE_TEXT_CLASSES[item.tone])}>
              {readiness[item.key]}
            </p>
            <p className="text-sm text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
