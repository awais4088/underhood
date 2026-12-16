import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLanguages } from '@/features/languages/hooks';
import { NO_COMPARISON } from '../constants';
import { comparisonTargets } from '../utils';

// Choose another language track for an explicit cross-language comparison. Hidden in skill tracks
// (comparisonTargets).
export function MentorCompareSelect({ language, value, onChange }) {
  const { data: languages } = useLanguages();
  const otherLanguages = comparisonTargets(language, languages);
  if (otherLanguages.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="mentor-compare" className="shrink-0 text-xs text-muted-foreground">
        Compare with
      </Label>
      <Select
        value={value ?? NO_COMPARISON}
        onValueChange={(selected) => onChange(selected === NO_COMPARISON ? null : selected)}
      >
        <SelectTrigger id="mentor-compare" size="sm" className="w-full min-w-0">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NO_COMPARISON}>No other language</SelectItem>
          {otherLanguages.map((other) => (
            <SelectItem key={other.id} value={other.id}>
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: other.color }}
                aria-hidden
              />
              {other.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
