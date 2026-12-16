// Pure helpers for quizzes (assessments).

// DOM id of a question on the quiz page, to jump to it.
export const questionElementId = (index) => `quiz-question-${index}`;

// A question counts as missed unless it got full marks.
const isMissed = (result) => result.score < 1;

// The graded questions of a finished quiz in review order: missed ones first, each group in quiz order.
// Returns [{ question, result, answer, index }] (index is the original position) and the missed count.
export function questionsForReview(assessment) {
  const items = assessment.questions.map((question, index) => ({
    question,
    index,
    result: assessment.results[index],
    answer: assessment.answers?.[index],
  }));
  const missed = items.filter((item) => isMissed(item.result));
  const correct = items.filter((item) => !isMissed(item.result));
  return { missed, correct };
}
