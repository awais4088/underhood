import { PREVIEW } from '../constants';
import { PreviewInterviewReport } from './PreviewInterviewReport';
import { PreviewMentorReply } from './PreviewMentorReply';
import { PreviewStepTracker } from './PreviewStepTracker';

// A stylized topic page (not a screenshot): the step tracker, a lesson line, the mentor answering with a
// text diagram, and an interview report floating on top. Decorative, so hidden from screen readers;
// the sections below say the same in words.
export function ProductPreview({ track }) {
  const color = track?.color ?? 'var(--brand)';
  return (
    <div aria-hidden className="relative mx-auto mt-16 max-w-5xl motion-safe:animate-rise sm:mt-20">
      <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-b from-brand/20 to-transparent blur-2xl" />
      <div className="overflow-hidden rounded-2xl border bg-card/90 shadow-2xl shadow-black/10 ring-1 ring-black/5 backdrop-blur dark:shadow-black/40 dark:ring-white/5">
        <WindowBar track={track} color={color} />
        <div className="grid gap-0 md:grid-cols-[1.25fr_1fr]">
          <div className="space-y-5 border-b p-5 sm:p-7 md:border-r md:border-b-0">
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground">{PREVIEW.module}</p>
              <p className="text-xl font-semibold tracking-tight sm:text-2xl">{PREVIEW.topic}</p>
            </div>
            <PreviewStepTracker color={color} />
            <div className="space-y-3 rounded-xl border bg-background/60 p-4">
              <p className="text-sm leading-relaxed">{PREVIEW.lesson}</p>
              <div className="space-y-2">
                <div className="h-2 w-11/12 rounded-full bg-muted" />
                <div className="h-2 w-9/12 rounded-full bg-muted" />
                <div className="h-2 w-10/12 rounded-full bg-muted" />
              </div>
            </div>
          </div>
          <PreviewMentorReply />
        </div>
      </div>
      <PreviewInterviewReport color={color} />
    </div>
  );
}

function WindowBar({ track, color }) {
  return (
    <div className="flex items-center gap-3 border-b bg-muted/40 px-4 py-2.5">
      <div className="flex gap-1.5">
        {['bg-foreground/15', 'bg-foreground/15', 'bg-foreground/15'].map((className, index) => (
          <span key={index} className={`size-2.5 rounded-full ${className}`} />
        ))}
      </div>
      {track && (
        <span className="flex items-center gap-1.5 rounded-md border bg-background px-2 py-0.5 text-xs font-medium">
          <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
          {track.name}
        </span>
      )}
    </div>
  );
}
