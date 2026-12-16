import { CheckCircle2, XCircle } from 'lucide-react';
import { CodeSnippet } from '@/components/common/CodeSnippet';
import { ATTENTION_BOX_CLASSES, ATTENTION_ICON_CLASSES } from '@/components/common/tones';
import { cn } from '@/lib/utils';
import { ResultTable } from './ResultTable';

function QueryTestResult({ result, index }) {
  const title = result.name || `Test ${index + 1}`;
  return (
    <li
      className={cn(
        'space-y-2 rounded-md border px-3 py-2 text-sm',
        result.passed ? 'border-success/40' : ATTENTION_BOX_CLASSES,
      )}
    >
      <p className="flex items-center gap-2 font-medium">
        {result.passed ? (
          <CheckCircle2 className="size-4 text-success" aria-hidden />
        ) : (
          <XCircle className={cn('size-4', ATTENTION_ICON_CLASSES)} aria-hidden />
        )}
        {title}
        <span className="sr-only">{result.passed ? 'passed' : 'failed'}</span>
      </p>
      {result.error && <p className="font-mono text-xs text-track-ink">{result.error}</p>}
      {result.reason && <p className="text-track-ink">{result.reason}</p>}
      {result.actual && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Your result</p>
          <ResultTable result={result.actual} caption={`Your result for ${title}`} />
        </div>
      )}
      {!result.passed && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Expected</p>
          <ResultTable result={result.expected} caption={`Expected result for ${title}`} />
        </div>
      )}
    </li>
  );
}

// Per-test results of a SQL run: pass or fail, why, your result table and (for a failed test) the
// expected one. `output.error` is a problem before any test ran (e.g. the setup failed).
export function QueryTestResults({ output }) {
  const passedCount = output.results.filter((result) => result.passed).length;
  return (
    <div className="space-y-3">
      {output.error && <CodeSnippet code={output.error} className={cn('border', ATTENTION_BOX_CLASSES)} />}
      {output.results.length > 0 && (
        <>
          <p className="text-sm font-medium">
            {passedCount} of {output.results.length} tests passed
          </p>
          <ul className="space-y-2">
            {output.results.map((result, index) => (
              <QueryTestResult key={index} result={result} index={index} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
