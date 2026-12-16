import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

// Page title with optional breadcrumbs and actions. breadcrumbs: [{ label, to }] or [{ label, onClick }]
// (e.g. revealing a module in the curriculum sidebar).
export function PageHeader({ title, description, breadcrumbs = [], actions, children, className }) {
  return (
    <header className={cn('mb-6 space-y-2', className)}>
      {breadcrumbs.length > 0 && (
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground"
        >
          {breadcrumbs.map((crumb, index) => (
            <span key={index} className="flex items-center gap-1">
              {crumb.to ? (
                <Link to={crumb.to} className="hover:text-foreground hover:underline">
                  {crumb.label}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={crumb.onClick}
                  className="text-left hover:text-foreground hover:underline"
                >
                  {crumb.label}
                </button>
              )}
              <ChevronRight className="size-3.5" aria-hidden />
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="max-w-3xl text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
}
