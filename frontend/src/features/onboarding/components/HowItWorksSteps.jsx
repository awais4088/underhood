import { BookOpen, ClipboardCheck, Code2, MessagesSquare } from 'lucide-react';
import { ANY_TRACK_CATEGORY_LABELS } from '@/features/evaluation/constants';
import { describeCategoryWeights } from '@/features/evaluation/utils';
import { formatPercent } from '@/lib/format';
import { cn } from '@/lib/utils';

// The learning loop of every topic, with the numbers taken from the tracks (`language` is any track
// summary from GET /api/languages: pass mark, interview-ready mark and score weights).
export function HowItWorksSteps({ language, layout = 'grid' }) {
  const steps = [
    {
      icon: BookOpen,
      title: 'Read',
      text: "Read the topic's lesson. The AI writes it the first time it's opened and saves it. Every lesson is open, so you can read ahead.",
    },
    {
      icon: ClipboardCheck,
      title: 'Pass the quiz',
      text: `Score ${formatPercent(language.pass_threshold)} or more to complete the topic. Quizzes unlock in order: completing a topic unlocks the next quiz.`,
    },
    {
      icon: Code2,
      title: 'Practice (optional)',
      text: 'Hands-on topics have exercises: code and SQL run in your browser, other tasks (configs, commands) are reviewed by the AI. Conceptual topics skip this step.',
    },
    {
      icon: MessagesSquare,
      title: 'Interview',
      text: `An AI interviewer questions you on a completed topic and scores your answers. ${formatPercent(language.interview_ready_threshold)} makes the topic interview-ready.`,
    },
  ];

  return (
    <div className="space-y-4">
      <ol className={cn('grid gap-3', layout === 'grid' && 'sm:grid-cols-2 lg:grid-cols-4')}>
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-3 rounded-lg border bg-background/60 p-3">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium tabular-nums">
              {index + 1}
            </span>
            <div className="min-w-0 space-y-1">
              <p className="flex items-center gap-1.5 font-medium">
                <step.icon className="size-4 text-muted-foreground" aria-hidden /> {step.title}
              </p>
              <p className="text-sm text-muted-foreground">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted-foreground">
        Your <span className="font-medium text-foreground">track score</span> combines{' '}
        {describeCategoryWeights(language.evaluation.categories, ANY_TRACK_CATEGORY_LABELS)}. Stuck? Ask the{' '}
        <span className="font-medium text-foreground">mentor</span> on any track page (press{' '}
        <kbd className="rounded border px-1 font-mono text-xs">/</kbd>).
      </p>
    </div>
  );
}
