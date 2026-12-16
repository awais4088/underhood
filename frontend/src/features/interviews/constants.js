// Must match the backend limits in InterviewStart.topic_ids and InterviewAnswer.content.
export const MAX_CONCEPTS_PER_INTERVIEW = 6;
export const MAX_ANSWER_LENGTH = 6000;

export const INTERVIEW_ROLES = {
  INTERVIEWER: 'interviewer',
  CANDIDATE: 'candidate',
};

export const READINESS_LABELS = {
  ready: 'Interview ready',
  almost_ready: 'Almost ready',
  not_ready: 'Not ready yet',
};

// StatusBadge tone for each readiness verdict.
export const READINESS_TONES = {
  ready: 'success',
  almost_ready: 'warning',
  not_ready: 'danger',
};

export const COMPETENCY_LABELS = {
  technical_accuracy: 'Technical accuracy',
  conceptual_understanding: 'Conceptual understanding',
  depth_of_explanation: 'Depth of explanation',
  practical_application: 'Practical application',
  problem_solving: 'Problem-solving',
  internal_implementation: 'Internal implementation',
  tradeoffs: 'Trade-offs',
};
