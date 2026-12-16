// Must match the backend limits in InterviewStart.topic_ids and InterviewAnswer.content.
export const MAX_TOPICS_PER_INTERVIEW = 6;
export const MAX_ANSWER_LENGTH = 6000;

export const INTERVIEW_ROLES = {
  INTERVIEWER: 'interviewer',
  CANDIDATE: 'candidate',
};

// Verdict on one interview (API `readiness`). Distinct from the topic status "Interview-ready".
export const READINESS_LABELS = {
  ready: 'Strong',
  almost_ready: 'Close',
  not_ready: 'Keep practicing',
};

// StatusBadge tone for each readiness verdict.
export const READINESS_TONES = {
  ready: 'success',
  almost_ready: 'caution',
  not_ready: 'attention',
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
