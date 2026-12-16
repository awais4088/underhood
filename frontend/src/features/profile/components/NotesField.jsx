import { CharacterCount } from '@/components/common/CharacterCount';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { NOTES_FIELD, NOTES_MAX_LENGTH } from '../constants';

// The optional note for the AI ("English is my second language…"), up to NOTES_MAX_LENGTH characters.
export function NotesField({ value, onChange }) {
  return (
    <div className="space-y-2">
      <Label htmlFor="profile-notes" className="flex items-baseline gap-2">
        {NOTES_FIELD.label}
        <span className="text-xs font-normal text-muted-foreground">{NOTES_FIELD.hint}</span>
      </Label>
      <Textarea
        id="profile-notes"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={NOTES_MAX_LENGTH}
        placeholder={NOTES_FIELD.placeholder}
        rows={3}
        aria-describedby="profile-notes-count"
      />
      <CharacterCount id="profile-notes-count" length={value.length} maxLength={NOTES_MAX_LENGTH} />
    </div>
  );
}
