import { CharacterCount } from '@/components/common/CharacterCount';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ABOUT_FIELD, ABOUT_MAX_LENGTH, ABOUT_MIN_LENGTH } from '../constants';
import { aboutCharactersToGo } from '../utils';

// The learner's own words in Settings (at least ABOUT_MIN_LENGTH characters once filled in). Older
// profiles have none yet: the label then invites them to write some.
export function AboutField({ value, onChange, hasSavedWords }) {
  const charactersToGo = value.trim() ? aboutCharactersToGo(value) : 0;
  return (
    <div className="space-y-2">
      <Label htmlFor="profile-about">{hasSavedWords ? ABOUT_FIELD.label : ABOUT_FIELD.emptyLabel}</Label>
      <p id="profile-about-description" className="text-sm text-muted-foreground">
        {ABOUT_FIELD.description}
      </p>
      <Textarea
        id="profile-about"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={ABOUT_MAX_LENGTH}
        placeholder={ABOUT_FIELD.placeholder}
        rows={3}
        className="min-h-24"
        aria-describedby="profile-about-description profile-about-hint profile-about-count"
      />
      <div className="flex flex-wrap justify-between gap-x-4 text-xs text-muted-foreground">
        <p id="profile-about-hint" aria-live="polite">
          {charactersToGo > 0 ? `At least ${ABOUT_MIN_LENGTH} characters (${charactersToGo} to go)` : ''}
        </p>
        <CharacterCount id="profile-about-count" length={value.length} maxLength={ABOUT_MAX_LENGTH} />
      </div>
    </div>
  );
}
