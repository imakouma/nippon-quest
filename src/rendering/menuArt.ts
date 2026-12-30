import type { ContentIndex } from '../core/content/loader';
import type { Monster } from '../core/content/schemas';
import { MONSTER_SIZE } from './battle/pixelArt';

const midBossIdsByAreas = new WeakMap<ContentIndex['areas'], Set<string>>();

function midBossIds(areas: ContentIndex['areas']): ReadonlySet<string> {
  const cached = midBossIdsByAreas.get(areas);
  if (cached) return cached;
  const ids = new Set<string>();
  for (const area of areas.values()) {
    if (area.midBoss) ids.add(area.midBoss);
  }
  midBossIdsByAreas.set(areas, ids);
  return ids;
}

/** バトルと図鑑で共通のモンスターサイズ。 */
export function monsterDisplaySize(def: Monster, content: Pick<ContentIndex, 'areas' | 'world'>): number {
  if (!content.areas.has(def.area) && content.world.islands.some((island) => island.id === def.area))
    return MONSTER_SIZE.islandBoss;
  if (midBossIds(content.areas).has(def.id)) return MONSTER_SIZE.midBoss;
  return def.isBoss ? MONSTER_SIZE.boss : MONSTER_SIZE.normal;
}
