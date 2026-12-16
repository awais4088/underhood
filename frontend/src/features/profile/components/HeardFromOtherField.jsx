import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { HEARD_FROM_OTHER_MAX_LENGTH } from '../constants';

// "Where?" after choosing "Somewhere else" (optional).
export function HeardFromOtherField({ value, onChange }) {
  return (
    <div className="space-y-2">
      <Label htmlFor="profile-heard-from-other">
        Where? <span className="text-xs font-normal text-muted-foreground">Optional</span>
      </Label>
      <Input
        id="profile-heard-from-other"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={HEARD_FROM_OTHER_MAX_LENGTH}
        className="h-11"
      />
    </div>
  );
}
