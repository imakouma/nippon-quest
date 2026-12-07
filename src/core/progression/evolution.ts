/**
 * 仲間モンスターの しんか。純粋関数のみ。
 * monsters の evolution { to, item, count?, minLevel? } を見て、手持ちの どうぐを count こ 使い、owned の monsterId を to に変える。
 * けいけんち・uid・ニックネームを引き継ぐ。上限が上がると、ためた経験値をレベルに反映する。
 * 図鑑に しんか後のモンスターを登録する。
 * しんか先にも evolution があれば、もう一度 しんかできる（ネブタン → ネブタムシャ → ネブタイショウ）。
 */
import type { Monster, Skill } from '../content/schemas';
import type { GameState, OwnedMonster } from '../state/schema';
import { levelForXp } from './battleResult';

export interface EvolutionInfo {
  to: Monster;
  itemId: string;
  /** しんかに使う どうぐの数 */
  need: number;
  /** 手持ちの しんかの どうぐの数 */
  have: number;
  minLevel: number;
  /** いま しんかできるか（どうぐが need こ以上あって、レベルも足りている） */
  ok: boolean;
}

/** その仲間が しんかできるモンスターなら、しんか先と条件。しんかしないモンスターは null */
export function evolutionOf(
  gs: GameState,
  owned: OwnedMonster,
  monsters: ReadonlyMap<string, Monster>,
): EvolutionInfo | null {
  const evo = monsters.get(owned.monsterId)?.evolution;
  const to = evo && monsters.get(evo.to);
  if (!evo || !to) return null;
  const need = evo.count ?? 1;
  const have = gs.inventory[evo.item] ?? 0;
  const minLevel = evo.minLevel ?? 1;
  return { to, itemId: evo.item, need, have, minLevel, ok: have >= need && owned.level >= minLevel };
}

/** しんかさせる。できないときは null（元の GameState は書き換えない） */
export function evolve(
  prev: GameState,
  uid: string,
  monsters: ReadonlyMap<string, Monster>,
  monsterXp: readonly number[],
  now = Date.now(),
): GameState | null {
  const owned = prev.party.owned.find((o) => o.uid === uid);
  const info = owned && evolutionOf(prev, owned, monsters);
  if (!owned || !info?.ok) return null;
  const gs = structuredClone(prev);
  const evolved = gs.party.owned.find((o) => o.uid === uid)!;
  evolved.monsterId = info.to.id;
  evolved.levelCap = Math.max(owned.levelCap, info.to.initialLevelCap);
  if (evolved.levelCap > owned.levelCap) {
    evolved.level = Math.max(owned.level, levelForXp(monsterXp, owned.xp, evolved.levelCap));
  }
  gs.inventory[info.itemId] = info.have - info.need;
  if (!gs.dex.monsters.includes(info.to.id)) gs.dex.monsters.push(info.to.id);
  gs.updatedAt = now;
  return gs;
}

/**
 * しんかで わざが どう かわるか。しんか前だけの わざ（こども わざ）は、しんか後に ふえた わざの うち
 * 属性と 教科が おなじで いちばん ★ の すくない わざに「しんか」する（ひのこ → ほのおのまい）。のこりは あたらしく おぼえた わざ
 */
export function skillChanges(
  from: Monster,
  to: Monster,
  skills: ReadonlyMap<string, Skill>,
): { evolved: [Skill, Skill][]; learned: Skill[] } {
  const get = (ids: readonly string[]) => ids.flatMap((id) => skills.get(id) ?? []);
  const lost = get(from.skills.filter((id) => !to.skills.includes(id)));
  const added = get(to.skills.filter((id) => !from.skills.includes(id)));
  const evolved: [Skill, Skill][] = [];
  for (const old of lost) {
    let next: Skill | undefined;
    for (const candidate of added) {
      if (candidate.element !== old.element || candidate.subject !== old.subject) continue;
      if (next && candidate.gauge >= next.gauge) continue;
      if (evolved.some(([, assigned]) => assigned === candidate)) continue;
      next = candidate;
    }
    if (next) evolved.push([old, next]);
  }
  return { evolved, learned: added.filter((s) => !evolved.some(([, n]) => n === s)) };
}
