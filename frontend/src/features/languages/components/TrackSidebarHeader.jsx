import { Progress } from '@/components/ui/progress';
import { SidebarHeader } from '@/components/ui/sidebar';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { formatPercent } from '@/lib/format';

// Top of the track sidebar: the track (switchable) and the learner's progress through it.
export function TrackSidebarHeader({ language }) {
  return (
    <SidebarHeader className="gap-3 border-b px-3 py-3">
      <LanguageSwitcher currentLanguageId={language.id} className="w-full bg-background font-medium" />
      <div className="space-y-1.5">
        <Progress
          value={language.progress_percent ?? 0}
          aria-label={`Track progress: ${formatPercent(language.progress_percent)}`}
          className="h-1.5 bg-track/15 [&>[data-slot=progress-indicator]]:bg-track"
        />
        <p className="flex justify-between text-xs text-muted-foreground tabular-nums">
          <span>
            {language.completed_topics}/{language.total_topics} topics complete
          </span>
          <span>{formatPercent(language.progress_percent)}</span>
        </p>
      </div>
    </SidebarHeader>
  );
}
