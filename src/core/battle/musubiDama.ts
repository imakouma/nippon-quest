import {
  KIZUNA_MUSUBI_DAMA_ID,
  KIWAMI_MUSUBI_DAMA_ID,
  knowledgeTalismanSubject,
} from '../../shared/musubiDama';
const MIN_TALISMAN_SCORE_FACTOR = 0.25;
const STANDARD_CAPTURE_RATE_BONUS = 0.15;
const SPEED_BONUS_MAX = 0.4;
const SPEED_BONUS_WINDOW_MS = 15_000;

export interface MusubiDamaAttempt {
  baseRate: number;
  hpRatio: number;
  score: number;
  timeMs: number;
  timeLimitScale: number;
  multiplier?: number;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));

/** ４回の判定をすべて通る確率が元の捕獲率になるようにする。 */
export function rollMusubiDama(
  chance: number,
  rng: Pick<Rng, 'chance'>,
): { success: boolean; shakes: number } {
  const probability = clamp01(chance);
  if (probability === 0) return { success: false, shakes: 0 };
  const check = probability ** 0.25;
  for (let shakes = 0; shakes < 4; shakes++) {
    if (!rng.chance(check)) return { success: false, shakes };
  }
  return { success: true, shakes: 3 };
}

export function canUseMusubiDama(input: { isBoss: boolean; hp: number; recruitRate: number }): boolean {
  return !input.isBoss && input.hp > 0 && input.recruitRate > 0;
}

export function musubiDamaMultiplier(itemId: string, enemySubject?: Monster['subjectAffinity']): number {
  if (enemySubject && knowledgeTalismanSubject(itemId) === enemySubject) return 1.5;
  return itemId === KIWAMI_MUSUBI_DAMA_ID ? 2.5 : itemId === KIZUNA_MUSUBI_DAMA_ID ? 1.5 : 1;
}

/** 通常のマナビモノに札を使うときの基礎捕獲率。 */
export function talismanBaseRate(recruitRate: number, isBoss = false): number {
  if (recruitRate <= 0 || isBoss) return recruitRate;
  return Math.min(1, recruitRate + STANDARD_CAPTURE_RATE_BONUS);
}

/** 札の捕獲計算に掛ける得点の係数。 */
export function talismanScoreFactor(score: number): number {
  return Math.max(MIN_TALISMAN_SCORE_FACTOR, clamp01(score));
}

/** 弱らせ方・正解度・速さのすべてが報われる、むすび玉専用の成功率。 */
export function musubiDamaChance(input: MusubiDamaAttempt): number {
  const score = talismanScoreFactor(input.score);
  if (input.baseRate <= 0) return 0;
  const hpChance = (clamp01(input.baseRate) * (3 - 2 * clamp01(input.hpRatio))) / 3;
  const timeScale = Number.isFinite(input.timeLimitScale) ? Math.max(0.1, input.timeLimitScale) : 1;
  const elapsed = Math.max(0, Number.isFinite(input.timeMs) ? input.timeMs : SPEED_BONUS_WINDOW_MS);
  const speedRatio = 1 - Math.min(1, elapsed / (SPEED_BONUS_WINDOW_MS * timeScale));
  return Math.min(0.9, hpChance * score * (1 + SPEED_BONUS_MAX * speedRatio) * (input.multiplier ?? 1));
}
import type { Item, Monster } from '../content/schemas';
import type { Rng } from '../rng';
import type { BattleActionRef, BattleEvent, BattleState, Command } from './types';

export function useMusubiDama(
  state: BattleState,
  item: Item,
  monster: Monster | undefined,
  command: Extract<Command, { kind: 'item' }>,
  rng: Rng,
  events: BattleEvent[],
  action: BattleActionRef,
): boolean {
  const count = state.ally.items[item.id] ?? 0;
  if (
    count <= 0 ||
    !item.use?.recruit ||
    !command.result ||
    !monster ||
    !canUseMusubiDama({
      isBoss: state.ruleset.recruitment.mode === 'disabled',
      hp: state.enemy.hp,
      recruitRate: monster.recruitRate,
    })
  )
    return false;
  state.ally.items[item.id] = count - 1;
  events.push({ t: 'itemUsed', ...action, itemId: item.id, targetId: state.enemy.id, side: 'enemy' });
  const chance = state.guaranteedMusubi
    ? 1
    : musubiDamaChance({
        baseRate: talismanBaseRate(monster.recruitRate, monster.isBoss),
        hpRatio: state.enemy.hp / Math.max(1, state.enemy.stats.hp),
        score: command.result.score,
        timeMs: command.result.timeMs,
        timeLimitScale: command.timeLimitScale ?? 1,
        multiplier: musubiDamaMultiplier(item.id, monster.subjectAffinity),
      });
  const { success, shakes } = rollMusubiDama(chance, rng);
  events.push({ t: 'recruitAttempt', ...action, targetId: state.enemy.id, success, chance, shakes });
  if (success) {
    state.outcome = 'recruited';
    events.push({ t: 'recruited', ...action, monsterId: state.enemy.refId });
  }
  return true;
}
