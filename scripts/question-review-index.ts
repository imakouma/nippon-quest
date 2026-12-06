import { toEntries } from '../src/tools/questionReviewEntries';
import type { QuestionBase } from '../src/questions/contracts';
import { orderUnitQuestions } from '../src/tools/nonMathReviewOrder';

function listingQuestion(question: QuestionBase): QuestionBase {
  const { id, subject, grade, type, unit, tags, explanation } = question;
  const source = question.payload as Record<string, unknown> | null | undefined;
  const payload: Record<string, unknown> = {};
  for (const key of ['prompt', 'hintWord', 'kanji', 'picture', 'promptImage', 'image', 'mode', 'answer']) {
    const value = source?.[key];
    if (typeof value === 'string' || typeof value === 'number') payload[key] = value;
  }
  for (const key of ['choices', 'words', 'cards']) {
    const options = source?.[key];
    if (!Array.isArray(options)) continue;
    payload[key] = options.map((option) => ({ id: option?.id, text: option?.text }));
    break;
  }
  return { id, subject, grade, type, unit, tags, explanation, payload };
}

export function buildQuestionReviewIndex(generatedAt: string, files: Record<string, unknown>) {
  const entries = toEntries(Object.entries(files).map(([file, raw]) => ({ file, raw })));
  const rows: Record<string, [QuestionBase | null, string | null, -1?][]> = {};
  for (const file of Object.keys(files)) rows[file] = [];
  for (const { file, index, q, problem } of entries) {
    rows[file]!.push(index < 0 ? [null, problem, -1] : [q && listingQuestion(q), problem]);
  }
  const visible = orderUnitQuestions(
    entries.filter((entry) => !entry.file.startsWith('questions/_samples/')),
  );
  const first = visible.slice(0, 200).map(({ file, index, q, problem }) => ({
    file,
    index,
    q: q && listingQuestion(q),
    problem,
  }));
  return { index: { generatedAt, rows }, firstPage: { generatedAt, rows: first, total: visible.length } };
}
