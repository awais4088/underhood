import { cn } from '@/lib/utils';

// Eyebrow, title and one line of text at the top of a landing page section. `id` goes on the title, for
// the section's aria-labelledby.
export function SectionHeading({ id, eyebrow, title, description, align = 'center', className }) {
  return (
    <div className={cn('max-w-2xl space-y-3', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow && <p className="text-sm font-semibold tracking-wide text-brand-ink uppercase">{eyebrow}</p>}
      <h2 id={id} className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {description && <p className="text-lg text-pretty text-muted-foreground">{description}</p>}
    </div>
  );
}
