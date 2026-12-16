import { Volume2, VolumeX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AbandonInterviewDialog } from './AbandonInterviewDialog';

// Progress through the interview, the read-aloud toggle and "End without scoring".
// readAloud comes from useReadQuestionsAloud; abandon: { onConfirm, disabled, isAbandoning }.
export function InterviewToolbar({ interview, readAloud, abandon }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-sm text-muted-foreground">
        Question {Math.max(interview.questions_asked, 1)} of {interview.max_questions}
      </p>
      <div className="flex gap-2">
        {readAloud.isSupported && (
          <Button variant="outline" onClick={readAloud.toggle} aria-pressed={readAloud.isOn}>
            {readAloud.isOn ? <Volume2 /> : <VolumeX />}
            Read questions aloud
          </Button>
        )}
        <AbandonInterviewDialog {...abandon} />
      </div>
    </div>
  );
}
