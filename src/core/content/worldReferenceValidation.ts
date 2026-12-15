import type { Area, Monster, World } from './schemas';

export function checkWorldReferences(
  c: { world: World; areas: ReadonlyMap<string, Area>; monsters: ReadonlyMap<string, Monster> },
  errs: string[],
): Map<string, string[]> {
  const islandIds = new Set<string>();
  const islandOrders = new Set<number>();
  const areaOwners = new Map<string, string[]>();

  for (const island of c.world.islands) {
    if (islandIds.has(island.id)) errs.push(`world: island id "${island.id}" が重複しています`);
    islandIds.add(island.id);
    if (
      island.opensAfter &&
      !c.world.islands.some((other) => other.id !== island.id && other.id === island.opensAfter)
    )
      errs.push(`world: island "${island.id}" の opensAfter "${island.opensAfter}" が ほかの島に ありません`);
    if (islandOrders.has(island.order)) errs.push(`world: island order ${island.order} が重複しています`);
    islandOrders.add(island.order);
    const ownAreas = new Set<string>();
    for (const a of island.areas)
      if (!c.areas.has(a)) errs.push(`world: island "${island.id}" の area "${a}" が存在しません`);
      else {
        if (ownAreas.has(a)) errs.push(`world: island "${island.id}" の area "${a}" が重複しています`);
        else {
          ownAreas.add(a);
          areaOwners.set(a, [...(areaOwners.get(a) ?? []), island.id]);
        }
      }
    if (island.status === 'playable') {
      const boss = c.monsters.get(island.bossId);
      if (!boss) errs.push(`world: island "${island.id}" の bossId "${island.bossId}" が存在しません`);
      else {
        if (!boss.isBoss)
          errs.push(`world: island "${island.id}" の bossId "${island.bossId}" は isBoss: true が必要です`);
        if (boss.area !== island.id)
          errs.push(
            `world: island "${island.id}" の bossId "${island.bossId}" の area が "${boss.area}" です`,
          );
      }
    }
  }
  for (const [areaId, owners] of areaOwners)
    if (owners.length > 1) errs.push(`world: area "${areaId}" が複数の島にあります: ${owners.join(', ')}`);
  return areaOwners;
}
