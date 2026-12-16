"""Input size limits, shared by the request schemas and the services.

They protect the AI prompts (and the bill) from oversized input. They are part of
the API contract, so they live here rather than in .env settings.
"""

MAX_ASSESSMENT_ANSWERS = 50  # answers accepted in one assessment submission
MAX_SHORT_ANSWER_CHARS = 4000  # one short answer, as sent to the grader

MAX_INTERVIEW_TOPICS = 6  # concepts in one interview
MAX_INTERVIEW_ANSWER_CHARS = 6000  # one interview answer

MAX_CHALLENGE_CODE_CHARS = 50_000  # submitted challenge code
MAX_TASK_ANSWER_CHARS = 12_000  # an answer to an AI-reviewed practice task, as sent to the reviewer

MAX_MENTOR_MESSAGES = 50  # messages accepted in one mentor request
MAX_MENTOR_QUESTION_CHARS = 1000  # one message the learner sends to the mentor (about 150 words)
MAX_MENTOR_MESSAGE_CHARS = 8000  # earlier mentor replies sent back as history (longer ones are truncated)
MENTOR_HISTORY_MESSAGES = 20  # most recent messages sent on to the AI
