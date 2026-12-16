import { cn } from '@/lib/utils';

// One card of the Settings page: a heading, one line about it, then its content.
export function SettingsSection({ id, title, description, children, className }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn('scroll-mt-20 rounded-xl border bg-card p-5 shadow-xs sm:p-7', className)}
    >
      <div className="mb-6 space-y-1">
        <h2 id={`${id}-heading`} className="text-lg font-semibold">
          {title}
        </h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}
