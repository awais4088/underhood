import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { QUESTION_TYPES } from '../constants';
import { QuestionHeader } from './QuestionHeader';

// One unanswered question: radio options for multiple choice, a text box for short answer.
export function AssessmentQuestionInput({ id, question, index, answer, onAnswer }) {
  const fieldId = `question-${index}`;
  return (
    <fieldset id={id} className="scroll-mt-32 space-y-3 rounded-lg border p-4">
      <legend className="sr-only">Question {index + 1}</legend>
      <QuestionHeader question={question} number={index + 1} />
      {question.type === QUESTION_TYPES.MULTIPLE_CHOICE ? (
        <RadioGroup
          value={answer === null || answer === undefined ? '' : String(answer)}
          onValueChange={(value) => onAnswer(Number(value))}
        >
          {question.options.map((option, optionIndex) => (
            <div key={optionIndex} className="flex items-start gap-2">
              <RadioGroupItem
                value={String(optionIndex)}
                id={`${fieldId}-option-${optionIndex}`}
                className="mt-0.5"
              />
              <Label htmlFor={`${fieldId}-option-${optionIndex}`} className="font-normal leading-snug">
                {option}
              </Label>
            </div>
          ))}
        </RadioGroup>
      ) : (
        <div className="space-y-1">
          <Label htmlFor={fieldId}>Your answer</Label>
          <Textarea
            id={fieldId}
            rows={4}
            value={answer ?? ''}
            onChange={(event) => onAnswer(event.target.value)}
          />
        </div>
      )}
    </fieldset>
  );
}
