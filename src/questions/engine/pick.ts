import { assignedSkillForQuestion } from '../../core/progression/subjectSkillAssignments';
/**
 * 出題選択（GDD §5.4）。
 *  - 教科・学年帯・タイプ・タグでフィルタ
 *  - 通常バトルでは未回答 → 未満点 → 満点済みの順で選び、同じ群で直近出題を避ける
 *  - 弱い単元 : 復習 = adaptiveWeakUnitRatio : 残り
 *  - 乱数はシード付き（対戦の決定論性のため）
 */
import type { QuestionBase, QuestionQuery } from '../contracts';
import type { QuestionBank } from './bank';
import type { MasteryStore } from './mastery';

export interface PickRng {
  next(): number; // [0,1)
}

export type BattleQuestionStatus = 'unanswered' | 'imperfect' | 'perfect';

export interface PickOptions {
  battleQuestionStatus?: (questionId: string) => BattleQuestionStatus;
  recentIds?: readonly string[];
  weakUnitRatio?: number; // 既定 0.7
  masteryThreshold?: number; // 既定 0.7
}

export function filterCandidates(bank: QuestionBank, q: QuestionQuery): QuestionBase[] {
  const [lo, hi] = q.gradeRange;
  const exclude = new Set(q.excludeIds ?? []);
  let list = bank.subject(q.subject).filter((x) => x.grade >= lo && x.grade <= hi && !exclude.has(x.id));
  if (q.units?.length) {
    const units = new Set(q.units);
    list = list.filter((x) => units.has(x.unit));
  }
  if (q.type) list = list.filter((x) => x.type === q.type);
  const assigned = q.tags?.find((tag) => tag.startsWith('assigned:'));
  if (assigned) {
    return list.filter(
      (question) => assignedSkillForQuestion(question.subject, question.id) === assigned.slice(9),
    );
  }
  if (q.tags?.length) {
    const tagged = list.filter((x) => q.tags!.every((t) => x.tags?.includes(t)));
    // タグ完全一致があればそれを優先。無ければ部分一致 → それも無ければタグ無視（出題ゼロを避ける）
    if (tagged.length) list = tagged;
    else {
      const partial = list.filter((x) => q.tags!.some((t) => x.tags?.includes(t)));
      if (partial.length) list = partial;
    }
  }
  return list;
}

function battleQuestionPool(
  candidates: QuestionBase[],
  statusOf: (questionId: string) => BattleQuestionStatus,
  recentIds: readonly string[],
): QuestionBase[] {
  const groups: Record<BattleQuestionStatus, QuestionBase[]> = { unanswered: [], imperfect: [], perfect: [] };
  for (const question of candidates) groups[statusOf(question.id)].push(question);

  const group = groups.unanswered.length
    ? groups.unanswered
    : groups.imperfect.length
      ? groups.imperfect
      : groups.perfect;
  const lastSeen = new Map(recentIds.map((id, index) => [id, index]));
  const fresh = group.filter((question) => !lastSeen.has(question.id));
  if (fresh.length) return fresh;

  const oldest = group.reduce((first, next) =>
    lastSeen.get(next.id)! < lastSeen.get(first.id)! ? next : first,
  );
  return [oldest];
}

export function pickQuestion(
  bank: QuestionBank,
  q: QuestionQuery,
  mastery: MasteryStore,
  rng: PickRng,
  opts: PickOptions = {},
): QuestionBase | null {
  const ratio = opts.weakUnitRatio ?? 0.7;
  const threshold = opts.masteryThreshold ?? 0.7;
  const recentIds = opts.recentIds ?? [];
  const query =
    !opts.battleQuestionStatus && recentIds.length
      ? { ...q, excludeIds: [...(q.excludeIds ?? []), ...recentIds] }
      : q;
  let candidates = filterCandidates(bank, query);
  if (candidates.length === 0) {
    // 除外を外して再挑戦（問題数が少ない単元で詰まらないように）
    candidates = filterCandidates(bank, { ...q, excludeIds: [] });
    if (candidates.length === 0) return null;
  }
  if (opts.battleQuestionStatus)
    candidates = battleQuestionPool(candidates, opts.battleQuestionStatus, recentIds);
  const units = [...new Set(candidates.map((c) => c.unit))];
  const preferred = new Set(q.preferUnits ?? mastery.weakUnits(units, threshold));
  const weak = candidates.filter((c) => preferred.has(c.unit));
  const review = candidates.filter((c) => !preferred.has(c.unit));
  const pool =
    weak.length && review.length ? (rng.next() < ratio ? weak : review) : weak.length ? weak : review;
  return pool[Math.floor(rng.next() * pool.length)] ?? null;
}
