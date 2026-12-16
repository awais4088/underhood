import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';

// Tables scroll sideways inside their own box instead of widening the page.
const COMPONENTS = {
  table: ({ node: _node, ...props }) => (
    <div className="not-prose my-6 overflow-x-auto rounded-lg border">
      <table
        className="w-full border-collapse text-sm [&_td]:border-t [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_th]:bg-muted/60 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-medium"
        {...props}
      />
    </div>
  ),
};

// Renders AI-generated or authored Markdown. Raw HTML in the source is not rendered.
export function Markdown({ children, className }) {
  return (
    <div
      className={cn(
        'prose prose-neutral max-w-none dark:prose-invert',
        'prose-headings:scroll-mt-32 prose-headings:font-semibold prose-headings:tracking-tight',
        'prose-a:text-track-ink prose-a:underline-offset-2',
        'prose-pre:rounded-lg prose-pre:border prose-pre:bg-muted/60 prose-pre:text-[0.85em] prose-pre:leading-relaxed prose-pre:text-foreground',
        'prose-code:rounded prose-code:font-normal prose-code:before:content-none prose-code:after:content-none',
        '[&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:text-[0.875em]',
        'prose-blockquote:border-l-track/50 prose-blockquote:font-normal prose-blockquote:not-italic',
        className,
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={COMPONENTS}>
        {children ?? ''}
      </ReactMarkdown>
    </div>
  );
}
