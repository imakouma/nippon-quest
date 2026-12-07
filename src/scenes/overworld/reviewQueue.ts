import {
  curriculumGraph,
  diagnosisCandidates,
  dueReviewQuestions,
  pickDiagnosticQuestion,
  questionLinksById,
} from '../../core/learning';
import type { GameState } from '../../core/state/schema';
import type { QuestionBank } from '../../questions/engine';

/** 復習で正解した問題を、保存可能な新しい状態としてまちがい一覧から外す。 */
export function clearReviewedMistake(prev: GameState, questionId: string, now = Date.now()): GameState {
  if (!prev.learning.mistakes.includes(questionId)) return prev;
  const dates = { ...prev.learning.mistakeDates };
  delete dates[questionId];
  return {
    ...prev,
    updatedAt: now,
    learning: {
      ...prev.learning,
      mistakes: prev.learning.mistakes.filter((id) => id !== questionId),
      mistakeDates: dates,
    },
  };
}

/** 誤答、切り分け問題、期限到来問題を重複なく組み合わせる。 */
export function buildReviewQueue(gs: GameState, bank: QuestionBank | undefined, now: number): string[] {
  if (!bank) return [];
  const mistakes = gs.learning.mistakes.filter((id) => bank.get(id));
  const attempts = gs.learning.attempts;
  let recentFailure: (typeof attempts)[number] | undefined;
  for (let index = attempts.length - 1; index >= 0; index--) {
    const attempt = attempts[index];
    if (attempt && attempt.score < 0.8 && questionLinksById.has(attempt.questionId)) {
      recentFailure = attempt;
      break;
    }
  }
  const sourceLink = recentFailure ? questionLinksById.get(recentFailure.questionId) : undefined;
  const diagnostic = sourceLink
    ? pickDiagnosticQuestion(
        curriculumGraph.questionLinks,
        diagnosisCandidates(
          curriculumGraph,
          sourceLink,
          gs.learning.conceptStates,
          recentFailure?.finalAnswer,
          now,
        ),
        [...mistakes, sourceLink.questionId],
        (questionId) => Boolean(bank.get(questionId)),
      )?.questionId
    : undefined;
  const ordered = [mistakes[0], diagnostic, ...mistakes.slice(1)];
  const queue = new Set(ordered.filter((id): id is string => Boolean(id)));
  if (queue.size >= 3) return [...queue].slice(0, 3);

  for (const { questionId } of dueReviewQuestions(
    curriculumGraph,
    gs.learning.conceptStates,
    now,
    mistakes,
  )) {
    if (bank.get(questionId)) queue.add(questionId);
    if (queue.size === 3) break;
  }
  return [...queue];
}
