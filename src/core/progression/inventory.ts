import { hasSpentSkillMp, restoreSkillMp, remainingSkillMp } from '../battle/skillMp';
/**
 * バッグ（どうぐ）と そうび。純粋関数のみ（GDD §4.6）。
 *  - つかう：HP・MP を かいふくする どうぐを フィールドで つかう
 *  - そうびする：バッグの そうびを その部位に つける（前の そうびは バッグに もどる）
 *  - はずす：そうびを バッグに もどす
 */
import { equipKinds, type EquipSet, type Item } from '../content/schemas';
import type { GameState } from '../state/schema';

export type EquipSlot = (typeof equipKinds)[number];
export const EQUIP_SLOTS: readonly EquipSlot[] = equipKinds;

export const isEquip = (it: Item): it is Item & { kind: EquipSlot } =>
  (EQUIP_SLOTS as readonly string[]).includes(it.kind);

/** セットそうびのそろいぐあい。効果計算は battle/factory の applyEquipment が持つ。 */
export function equipSetProgress(
  set: EquipSet,
  equipment: GameState['player']['equipment'],
): { have: number; total: number; complete: boolean } {
  const worn = Object.values(equipment);
  const have = set.pieces.filter((id) => worn.includes(id)).length;
  return { have, total: set.pieces.length, complete: have === set.pieces.length };
}

const canReturnToInventory = (gs: GameState, id: string): boolean => {
  const count = gs.inventory[id] ?? 0;
  return Number.isSafeInteger(count) && count >= 0 && count < Number.MAX_SAFE_INTEGER;
};

/** つかえる どうぐか（かいふくの どうぐで、HP か MP が へっている） */
export function canUse(gs: GameState, it: Item, max: { hp: number; mp: number }): boolean {
  if (it.kind !== 'consumable' || !it.use || (gs.inventory[it.id] ?? 0) <= 0) return false;
  return (
    (!!it.use.heal && gs.player.hp < max.hp) ||
    (!!it.use.mp && (gs.player.mp < max.mp || hasSpentSkillMp(gs.player.skillMp)))
  );
}

/** どうぐを つかう。つかえなければ null。healed／mpRestored＝ほんとうに かいふくした HP／MP */
export function useItem(
  prev: GameState,
  it: Item,
  max: { hp: number; mp: number },
  now = Date.now(),
): { state: GameState; healed: number; mpRestored: number } | null {
  if (!canUse(prev, it, max)) return null;
  const gs = structuredClone(prev);
  const hp = Math.min(max.hp, gs.player.hp + (it.use?.heal ?? 0));
  const healed = hp - gs.player.hp;
  gs.player.hp = hp;
  const mp = Math.min(max.mp, gs.player.mp + (it.use?.mp ?? 0));
  const legacyMpRestored = mp - gs.player.mp;
  const skillMp = gs.player.skillMp;
  const spent = Object.keys(skillMp ?? {});
  const before = spent.map((id) => remainingSkillMp(skillMp, id));
  if (it.use?.mp) restoreSkillMp(skillMp, it.use.mp);
  const mpRestored = Math.max(
    legacyMpRestored,
    ...spent.map((id, i) => remainingSkillMp(skillMp, id) - before[i]!),
  );
  gs.player.mp = mp;
  gs.inventory[it.id] = (gs.inventory[it.id] ?? 0) - 1;
  gs.updatedAt = now;
  return { state: gs, healed, mpRestored };
}

/** そうびする（バッグから 1 つ へる。前の そうびは バッグへ）。そうびでない・もっていないなら null */
export function equipItem(prev: GameState, it: Item, now = Date.now()): GameState | null {
  if (!isEquip(it) || (prev.inventory[it.id] ?? 0) <= 0) return null;
  const old = prev.player.equipment[it.kind];
  if (old && old !== it.id && !canReturnToInventory(prev, old)) return null;
  const gs = structuredClone(prev);
  if (old !== it.id) {
    if (old) gs.inventory[old] = (gs.inventory[old] ?? 0) + 1;
    gs.inventory[it.id] = (gs.inventory[it.id] ?? 0) - 1;
  }
  gs.player.equipment[it.kind] = it.id;
  if (!gs.dex.items.includes(it.id)) gs.dex.items.push(it.id);
  gs.updatedAt = now;
  return gs;
}

/** そうびを はずして バッグに もどす。何も つけていなければ null */
export function unequip(prev: GameState, slot: EquipSlot, now = Date.now()): GameState | null {
  const id = prev.player.equipment[slot];
  if (!id || !canReturnToInventory(prev, id)) return null;
  const gs = structuredClone(prev);
  delete gs.player.equipment[slot];
  delete gs.party.bagPlacements[`eq:${slot}`];
  gs.inventory[id] = (gs.inventory[id] ?? 0) + 1;
  gs.updatedAt = now;
  return gs;
}
