import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLanguages } from '@/features/languages/hooks';
import { NO_COMPARISON } from '../constants';

// Choose another language for an explicit cross-language comparison.
export function MentorCompareSelect({ languageId, value, onChange }) {
  const { data: languages } = useLanguages();
  const otherLanguages = languages?.filter((language) => language.id !== languageId) ?? [];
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
          {otherLanguages.map((language) => (
            <SelectItem key={language.id} value={language.id}>
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: language.color }}
                aria-hidden
              />
              {language.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
