/** 闘技場とマップ訪問の進行。UI や Phaser に依存しない純粋関数だけを置く。 */
import type { GameState } from '../state/schema';
import { addProgressValue } from '../../shared/safeInteger';

/** しょうきんは あいての レベル × 20G（Lv3 の 60G が これまでの きじゅん） */
export const ARENA_PRIZE_PER_LEVEL = 20;

/**
 * 勝利の けいけんちは レベル × 4。
 * Lv3 の あいて（リンゴロン）を たおしたときの バトル経験値 12 を きじゅんに、
 * レベル比で ふやす（12 × レベル / 3 ＝ 4 × レベル）。
 */
export const ARENA_XP_PER_LEVEL = 4;

/** その レベルの あいてに かったときの しょうきん */
export function arenaPrize(heroLevel: number): number {
  return Math.max(0, heroLevel) * ARENA_PRIZE_PER_LEVEL;
}

/** その レベルの あいてに かったときの けいけんち（バトルの けいけんちとは べつに もらえる） */
export function arenaVictoryXp(heroLevel: number): number {
  return Math.max(0, heroLevel) * ARENA_XP_PER_LEVEL;
}

/** progress.eventsDone に入れる「その ライバルを たおした」しるし */
export const arenaRivalFlag = (rivalId: string): string => `arena.${rivalId}`;

/** その ライバルを もう たおしたか（たおした あいてには 再挑戦できない） */
export function isArenaRivalDefeated(gs: GameState, rivalId: string): boolean {
  return gs.progress.eventsDone.includes(arenaRivalFlag(rivalId));
}

/** 闘技場の勝利報酬（しょうきん・けいけんち）とバッジ、勝利フラグを反映する。 */
export function applyArenaVictory(
  prev: GameState,
  rival: { id: string; heroLevel: number },
  now = Date.now(),
): GameState {
  if (isArenaRivalDefeated(prev, rival.id)) return prev;
  const next = structuredClone(prev);
  next.player.gold = addProgressValue(next.player.gold, arenaPrize(rival.heroLevel));
  next.player.xp = addProgressValue(next.player.xp, arenaVictoryXp(rival.heroLevel));
  next.arena.badges = addProgressValue(next.arena.badges, 1);
  next.progress.eventsDone.push(arenaRivalFlag(rival.id));
  next.updatedAt = now;
  return next;
}

/** マップの初回訪問を記録する。記録済みなら同じ状態を返す。 */
export function markMapVisited(prev: GameState, mapKey: string, now = Date.now()): GameState {
  const key = `visit:${mapKey}`;
  if (prev.progress.counters[key]) return prev;
  return {
    ...prev,
    updatedAt: now,
    progress: { ...prev.progress, counters: { ...prev.progress.counters, [key]: 1 } },
  };
}
