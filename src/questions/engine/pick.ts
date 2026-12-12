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

function requiredAssignment(q: QuestionQuery): string | undefined {
  return q.tags?.find((tag) => tag.startsWith('assigned:'))?.slice(9);
}

function candidateMatches(q: QuestionQuery, assigned: string | undefined): (x: QuestionBase) => boolean {
  const [lo, hi] = q.gradeRange;
  const exclude = new Set(q.excludeIds);
  const units = q.units?.length ? new Set(q.units) : undefined;
  return ({ grade, id, unit, type, subject }) =>
    grade >= lo &&
    grade <= hi &&
    !exclude.has(id) &&
    (!units || units.has(unit)) &&
    (!q.type || type === q.type) &&
    (assigned === undefined || assignedSkillForQuestion(subject, id) === assigned);
}

/** 通常のタグは候補の優先順位だけに使う。 */
export function hasCandidate(bank: QuestionBank, q: QuestionQuery): boolean {
  return bank.subject(q.subject).some(candidateMatches(q, requiredAssignment(q)));
}

export function filterCandidates(bank: QuestionBank, q: QuestionQuery): QuestionBase[] {
  const assigned = requiredAssignment(q);
  let list = bank.subject(q.subject).filter(candidateMatches(q, assigned));
  if (assigned !== undefined) return list;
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
  const preferred = new Set(
    q.preferUnits ??
      [...new Set(candidates.map((candidate) => candidate.unit))].filter(
        (unit) => mastery.get(unit) < threshold,
      ),
  );
  const weak = candidates.filter((c) => preferred.has(c.unit));
  const review = candidates.filter((c) => !preferred.has(c.unit));
  const pool =
    weak.length && review.length ? (rng.next() < ratio ? weak : review) : weak.length ? weak : review;
  return pool[Math.floor(rng.next() * pool.length)] ?? null;
}
