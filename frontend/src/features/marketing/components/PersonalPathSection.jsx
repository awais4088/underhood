import { Check } from 'lucide-react';
import { PERSONAL_PATH_SECTION, SECTION_IDS } from '../constants';
import { PathExampleFlow } from './PathExampleFlow';
import { SectionHeading } from './SectionHeading';

// "A course built around you": one sentence becomes a path through a track, then topic steps, shown as an
// example drawn in code (labeled as one), with three short points under it.
export function PersonalPathSection({ tracks }) {
  const track = tracks?.find((candidate) => candidate.name === PERSONAL_PATH_SECTION.track);
  return (
    <section
      id={SECTION_IDS.personalPath}
      aria-labelledby="personal-path-heading"
      className="relative isolate scroll-mt-16 overflow-hidden border-t py-20 sm:py-28"
    >
      <div
        aria-hidden
        className="absolute top-1/3 left-1/2 -z-10 h-[28rem] w-[min(60rem,120vw)] -translate-x-1/2 rounded-full bg-brand/10 blur-3xl"
      />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          id="personal-path-heading"
          eyebrow={PERSONAL_PATH_SECTION.eyebrow}
          title={PERSONAL_PATH_SECTION.title}
          description={PERSONAL_PATH_SECTION.description}
        />
        <PathExampleFlow color={track?.color ?? 'var(--brand)'} />
        <ul className="mx-auto mt-12 grid max-w-5xl gap-6 sm:grid-cols-3">
          {PERSONAL_PATH_SECTION.points.map((point) => (
            <li key={point.title} className="flex gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand-ink">
                <Check className="size-3.5" strokeWidth={3} aria-hidden />
              </span>
              <div className="space-y-1">
                <h3 className="font-semibold">{point.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{point.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
