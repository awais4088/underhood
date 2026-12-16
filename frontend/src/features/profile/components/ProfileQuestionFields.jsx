import { HEARD_FROM_OTHER } from '../constants';
import { HeardFromOtherField } from './HeardFromOtherField';
import { OptionCards } from './OptionCards';

// One question's answer cards, plus the "Where?" field under "Somewhere else". `headingId` names the
// heading that labels the group.
export function ProfileQuestionFields({ question, values, onChange, headingId, size }) {
  return (
    <div className="space-y-4">
      <OptionCards
        name={question.field}
        options={question.options}
        value={values[question.field]}
        onChange={(value) => onChange(question.field, value)}
        labelledBy={headingId}
        size={size}
      />
      {question.field === 'heard_from' && values.heard_from === HEARD_FROM_OTHER && (
        <HeardFromOtherField
          value={values.heard_from_other}
          onChange={(value) => onChange('heard_from_other', value)}
        />
      )}
    </div>
  );
}
