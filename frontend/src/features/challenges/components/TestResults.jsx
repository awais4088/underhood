import { CheckCircle2, XCircle } from 'lucide-react';
import { CodeSnippet } from '@/components/common/CodeSnippet';
import { ATTENTION_BOX_CLASSES, ATTENTION_ICON_CLASSES } from '@/components/common/tones';
import { cn } from '@/lib/utils';

const formatJson = (value) => JSON.stringify(value);

// Per-test results of a run, plus anything the code printed and any error.
export function TestResults({ output, tests }) {
  const passedCount = output.results.filter((result) => result.passed).length;
  return (
    <div className="space-y-3">
      {output.error && <CodeSnippet code={output.error} className={cn('border', ATTENTION_BOX_CLASSES)} />}
      {output.results.length > 0 && (
        <>
          <p className="text-sm font-medium">
            {passedCount} of {output.results.length} tests passed
          </p>
          <ul className="space-y-1">
            {output.results.map((result, index) => (
              <li
                key={index}
                className={cn(
                  'rounded-md border px-3 py-2 font-mono text-xs',
                  result.passed ? 'border-success/40' : ATTENTION_BOX_CLASSES,
                )}
              >
                <span className="flex items-center gap-2 font-sans text-sm">
                  {result.passed ? (
                    <CheckCircle2 className="size-4 text-success" aria-hidden />
                  ) : (
                    <XCircle className={cn('size-4', ATTENTION_ICON_CLASSES)} aria-hidden />
                  )}
                  Test {index + 1}
                  <span className="sr-only">{result.passed ? 'passed' : 'failed'}</span>
                </span>
                <span className="block">args: {formatJson(tests[index]?.args)}</span>
                <span className="block">expected: {formatJson(result.expected)}</span>
                {result.error ? (
                  <span className="block text-track-ink">{result.error}</span>
                ) : (
                  <span className="block">actual: {formatJson(result.actual)}</span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      {output.stdout && (
        <div>
          <p className="mb-1 text-sm font-medium">Output</p>
          <CodeSnippet code={output.stdout} />
        </div>
      )}
    </div>
  );
}
