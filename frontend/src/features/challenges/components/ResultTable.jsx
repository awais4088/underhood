import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

// Most rows shown for one result; the rest are summarized.
const MAX_ROWS = 20;

const formatCell = (value) =>
  value === null ? 'NULL' : typeof value === 'object' ? JSON.stringify(value) : String(value);

// A query result ({ columns, rows }) as a small table that scrolls sideways inside its box.
export function ResultTable({ result, caption }) {
  const hiddenRows = result.rows.length - MAX_ROWS;
  return (
    <div className="overflow-x-auto rounded-md border">
      <Table className="font-mono text-xs">
        <caption className="sr-only">{caption}</caption>
        <TableHeader>
          <TableRow>
            {result.columns.map((column, index) => (
              <TableHead key={index} className="h-8">
                {column}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {result.rows.slice(0, MAX_ROWS).map((row, rowIndex) => (
            <TableRow key={rowIndex}>
              {row.map((value, index) => (
                <TableCell key={index} className={value === null ? 'py-1 text-muted-foreground' : 'py-1'}>
                  {formatCell(value)}
                </TableCell>
              ))}
            </TableRow>
          ))}
          {result.rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={Math.max(result.columns.length, 1)} className="py-1 text-muted-foreground">
                (no rows)
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      {hiddenRows > 0 && (
        <p className="px-2 py-1 text-xs text-muted-foreground">…and {hiddenRows} more rows</p>
      )}
    </div>
  );
}
