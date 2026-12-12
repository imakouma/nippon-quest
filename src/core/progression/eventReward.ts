/**
 * 名所イベントの報酬（GDD §7）。score → rewardByScore の段 → GameState に反映。純粋関数のみ。
 * 文言は持たない。何を手に入れたか（RewardLine）だけ返し、画面側が ja.json の field.reward* で文にする。
 */
import type { Reward } from '../content/schemas';
import type { GameState } from '../state/schema';
import { areaBossFlag } from './route';
import { addProgressValue } from '../../shared/safeInteger';

export interface RewardTier {
  min: number;
  reward: Reward;
}

export const TRIAL_CORE_ID = 'trial-core';

export function applyFirstBossReward(
  prev: GameState,
  complete: (state: GameState) => GameState,
  count: number,
): { state: GameState; awarded: number } {
  const completed = complete(prev);
  if (completed === prev) return { state: prev, awarded: 0 };
  const before = completed.inventory[TRIAL_CORE_ID] ?? 0;
  const after = addProgressValue(before, count);
  return {
    state: {
      ...completed,
      inventory: {
        ...completed.inventory,
        [TRIAL_CORE_ID]: after,
      },
      dex: {
        ...completed.dex,
        items: completed.dex.items.includes(TRIAL_CORE_ID)
          ? completed.dex.items
          : [...completed.dex.items, TRIAL_CORE_ID],
      },
    },
    awarded: after - before,
  };
}

export const rewardMarkedBoss = (prev: GameState, flag: string, count: number) =>
  applyFirstBossReward(prev, (state) => markDone(state, { flag }), count);

export const rewardAreaBoss = (prev: GameState, areaId: string) => {
  if (prev.progress.eventsDone.includes(areaBossFlag(areaId))) {
    return { state: earnAreaSign(prev, areaId), awarded: 0 };
  }
  return applyFirstBossReward(prev, (state) => earnAreaSign(state, areaId), 2);
};

/** score 以下でいちばん高い段の報酬。どれにも届かなければいちばん低い段（score 0 でも必ず何かもらえる） */
export function pickReward(tiers: readonly RewardTier[], score: number): Reward {
  let earned: RewardTier | undefined;
  let earnedMin = -Infinity;
  let fallback: RewardTier | undefined;
  let fallbackMin = Infinity;
  for (const tier of tiers) {
    const min = tier.min;
    if (score >= min && (!earned || min > earnedMin)) {
      earned = tier;
      earnedMin = min;
    }
    // 同じ最低条件が並ぶ場合、未到達時は従来どおり最後の報酬を使う。
    if (min <= fallbackMin) {
      fallback = tier;
      fallbackMin = min;
    }
  }
  return (earned ?? fallback)?.reward ?? {};
}

export type RewardLine =
  | { kind: 'xp' | 'gold'; n: number }
  | { kind: 'item'; id: string; n: number }
  | { kind: 'skill' | 'recipe' | 'title'; id: string }
  | { kind: 'monster' };

type EventCompletion = { eventId?: string; stamp?: string; flag?: string };

export function applyReward(
  prev: GameState,
  r: Reward,
  now = Date.now(),
  completion?: EventCompletion,
): { state: GameState; lines: RewardLine[] } {
  const gs = structuredClone(prev);
  const lines: RewardLine[] = [];
  if (r.xp) {
    gs.player.xp = addProgressValue(gs.player.xp, r.xp);
    const gained = gs.player.xp - prev.player.xp;
    if (gained > 0) lines.push({ kind: 'xp', n: gained });
  }
  if (r.gold) {
    gs.player.gold = addProgressValue(gs.player.gold, r.gold);
    const gained = gs.player.gold - prev.player.gold;
    if (gained > 0) lines.push({ kind: 'gold', n: gained });
  }
  for (const it of r.items ?? []) {
    const n = it.n ?? 1;
    const before = gs.inventory[it.itemId] ?? 0;
    const total = addProgressValue(before, n);
    gs.inventory[it.itemId] = total;
    if (!gs.dex.items.includes(it.itemId)) gs.dex.items.push(it.itemId);
    if (total > before) lines.push({ kind: 'item', id: it.itemId, n: total - before });
  }
  for (const s of r.skills ?? []) {
    if (gs.player.skills.includes(s)) continue;
    gs.player.skills.push(s);
    lines.push({ kind: 'skill', id: s });
  }
  for (const rc of r.recipes ?? []) {
    if (gs.progress.unlockedRecipes.includes(rc)) continue;
    gs.progress.unlockedRecipes.push(rc);
    lines.push({ kind: 'recipe', id: rc });
  }
  let unlockedMonster = false;
  for (const monsterId of r.unlockMonsters ?? []) {
    if (gs.progress.unlockedMonsters.includes(monsterId)) continue;
    gs.progress.unlockedMonsters.push(monsterId);
    unlockedMonster = true;
  }
  if (unlockedMonster) lines.push({ kind: 'monster' });
  if (r.title && !gs.progress.titles.includes(r.title)) {
    gs.progress.titles.push(r.title);
    lines.push({ kind: 'title', id: r.title });
  }
  if (completion) recordCompletion(gs, completion);
  gs.updatedAt = now;
  return { state: gs, lines };
}

/**
 * イベント・名所を「おわった」ことにする。
 *  - eventId: チャレンジを終えたイベント（progress.eventsDone）。★ 看板が金色になり、once のイベントは二度と自動では始まらない
 *  - stamp:   名所スタンプ（dex.motifs）
 *  - flag:    中ボス撃破などのしるし（progress.eventsDone）
 */
export function markDone(prev: GameState, o: EventCompletion, now = Date.now()): GameState {
  const changed =
    [o.eventId, o.flag].some((id) => id && !prev.progress.eventsDone.includes(id)) ||
    Boolean(o.stamp && !prev.dex.motifs.includes(o.stamp));
  if (!changed) return prev;
  const gs = structuredClone(prev);
  recordCompletion(gs, o);
  gs.updatedAt = now;
  return gs;
}

function recordCompletion(gs: GameState, o: EventCompletion): void {
  for (const id of [o.eventId, o.flag])
    if (id && !gs.progress.eventsDone.includes(id)) gs.progress.eventsDone.push(id);
  if (o.stamp && !gs.dex.motifs.includes(o.stamp)) gs.dex.motifs.push(o.stamp);
}

/** 県ボスを倒した：「県のしるし」（progress.areaSigns）を もらい、ボスを倒した しるし（eventsDone）を つける */
export function earnAreaSign(prev: GameState, areaId: string, now = Date.now()): GameState {
  const gs = markDone(prev, { flag: areaBossFlag(areaId) }, now);
  if (gs.progress.areaSigns.includes(areaId)) return gs;
  return {
    ...gs,
    updatedAt: now,
    progress: { ...gs.progress, areaSigns: [...gs.progress.areaSigns, areaId] },
  };
}
