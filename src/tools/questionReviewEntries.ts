import { questionBaseSchema, type QuestionBase } from '../questions/contracts';
import { questionHasAnswerContext } from '../questions/engine/questionQuality';
import { calculationProblem } from '../questions/renderers/random-calculation/schema';
import { getRenderer } from '../questions/renderers/registry';
import { tOpt } from '../ui/i18n';
import { stripRuby } from '../ui/ruby';

export interface QuestionEntry {
  /** "<ファイル>#<何番目>" */
  key: string;
  file: string;
  index: number;
  /** 共通部分（QuestionBase）が 読めたとき */
  q: QuestionBase | null;
  /** スキーマに 合わない・未登録タイプ・id の 重複 など */
  problem: string | null;
}

const issues = (e: { issues: { path: (string | number)[]; message: string }[] }) =>
  e.issues.map((i) => `${i.path.join('.') || '(ぜんたい)'}: ${i.message}`).join('; ');

/** 問題 1 つを ゲーム（QuestionBank）と同じ 手順で たしかめる */
export function checkQuestion(file: string, index: number, raw: unknown): QuestionEntry {
  const key = `${file}#${index}`;
  const b = questionBaseSchema.safeParse(raw);
  if (!b.success) return { key, file, index, q: null, problem: issues(b.error) };
  const q = b.data as QuestionBase;
  const r = getRenderer(q.type);
  if (!r) return { key, file, index, q, problem: `未登録の問題タイプ "${q.type}"` };
  const problem = calculationProblem(q);
  if (problem) return { key, file, index, q, problem };
  const p = r.schema.safeParse(q.payload);
  if (p.success && !questionHasAnswerContext({ ...q, payload: p.data }))
    return {
      key,
      file,
      index,
      q,
      problem: stripRuby(tOpt('tools.playground.missingQuestionContext') ?? '', 'kanji'),
    };
  return p.success
    ? { key, file, index, q: { ...q, payload: p.data }, problem: null }
    : { key, file, index, q, problem: `payload: ${issues(p.error)}` };
}

/** 問題ファイル ぜんぶを いちらん用に（id の 重複も エラーにする） */
export function toEntries(files: { file: string; raw: unknown }[]): QuestionEntry[] {
  const list = files.flatMap(({ file, raw }) =>
    Array.isArray(raw)
      ? raw.map((r, i) => checkQuestion(file, i, r))
      : [{ key: `${file}#-1`, file, index: -1, q: null, problem: '問題ファイルが 配列では ありません' }],
  );
  const count = new Map<string, number>();
  for (const e of list) if (e.q) count.set(e.q.id, (count.get(e.q.id) ?? 0) + 1);
  return list.map((e) =>
    e.q && !e.problem && (count.get(e.q.id) ?? 0) > 1 ? { ...e, problem: `id "${e.q.id}" が 重複` } : e,
  );
}

export function parseQuestion(text: string): QuestionBase | null {
  try {
    const parsed = questionBaseSchema.safeParse(JSON.parse(text));
    return parsed.success ? (parsed.data as QuestionBase) : null;
  } catch {
    return null;
  }
}
