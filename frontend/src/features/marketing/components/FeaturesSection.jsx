import { FEATURES_SECTION, SECTION_IDS } from '../constants';
import { FEATURES } from '../content';
import { SectionHeading } from './SectionHeading';

// What makes Underhood different, as a grid of six short cards.
export function FeaturesSection() {
  return (
    <section
      id={SECTION_IDS.features}
      aria-labelledby="features-heading"
      className="scroll-mt-16 border-t bg-muted/30 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          id="features-heading"
          eyebrow={FEATURES_SECTION.eyebrow}
          title={FEATURES_SECTION.title}
          description={FEATURES_SECTION.description}
        />
        <ul className="mt-14 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="space-y-3 bg-card p-7">
              <span className="flex size-10 items-center justify-center rounded-xl bg-brand/12 text-brand-ink">
                <feature.icon className="size-5" aria-hidden />
              </span>
              <h3 className="font-semibold">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{feature.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
