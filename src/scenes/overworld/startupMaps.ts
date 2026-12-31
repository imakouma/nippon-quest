import Phaser from 'phaser';
import type { ResumeMapArea } from './fieldMapCatalog';
import { areaIdFromMapKey, baseMapKey } from './geography';

export const WORLD_MAP_KEY = 'worldmap';

/** Prepare the same Phaser caches used by normal scene loading. Failed reads are retried by the scene. */
export async function prepareStartupMaps(
  cache: Phaser.Cache.CacheManager,
  mapKey: string,
  areas?: ReadonlyMap<string, ResumeMapArea>,
): Promise<void> {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const read = async (path: string, store: (data: object) => void) => {
    try {
      const response = await fetch(`${base}/${path}`, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) return;
      const data: unknown = await response.json();
      if (data && typeof data === 'object' && !Array.isArray(data)) store(data);
    } catch {
      // Fall back to the scene loader, including on browsers without AbortSignal.timeout.
    }
  };
  const minimap = baseMapKey(mapKey, areas?.get(areaIdFromMapKey(mapKey))?.mapKeys?.field);
  const tilemap = (key: string) =>
    !cache.tilemap.exists(key) &&
    read(`maps/${key}.json`, (data) => {
      cache.tilemap.add(key, { format: Phaser.Tilemaps.Formats.TILED_JSON, data });
    });
  await Promise.all([
    tilemap(mapKey),
    minimap !== mapKey && tilemap(minimap),
    !cache.json.exists(WORLD_MAP_KEY) && read('worldmap.json', (data) => cache.json.add(WORLD_MAP_KEY, data)),
  ]);
}
