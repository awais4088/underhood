import { PROFILE_CHIP_FIELDS } from '../constants';
import { ProfileChipSelect } from './ProfileChipSelect';

// Level, goal and focus as chips the learner can change (summary card and Settings).
export function ProfileChips({ values, onChange }) {
  return (
    <div className="flex flex-wrap gap-2">
      {PROFILE_CHIP_FIELDS.map((field) => (
        <ProfileChipSelect key={field} field={field} value={values[field]} onChange={onChange} />
      ))}
    </div>
  );
}
