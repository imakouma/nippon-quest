import type Phaser from 'phaser';
import { preloadRealWorldLandmarks } from './realWorldLandmarks';
import { WORLD_MAP_KEY } from './startupMaps';
export { WORLD_MAP_KEY } from './startupMaps';

const nearbyTownTimeout = 12_000;

export function queueFieldMaps(
  scene: Phaser.Scene,
  mapKey: string,
  baseKey: string,
  areaMaps?: { field: string; town: string },
): void {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  // A save can start in town. Load its field layout alongside the minimap, before the first exit.
  preloadRealWorldLandmarks(scene, areaMaps?.town === mapKey ? areaMaps.field : mapKey);
  if (!scene.cache.tilemap.exists(mapKey)) scene.load.tilemapTiledJSON(mapKey, `${base}/maps/${mapKey}.json`);
  // 町・ダンジョンでも、ミニマップには県のフィールドを表示する。
  if (baseKey !== mapKey && !scene.cache.tilemap.exists(baseKey))
    scene.load.tilemapTiledJSON(baseKey, `${base}/maps/${baseKey}.json`);
  if (!scene.cache.json.exists(WORLD_MAP_KEY)) scene.load.json(WORLD_MAP_KEY, `${base}/worldmap.json`);

  // 町の入口を踏む前に、同じ県のフィールドのロード中に町のマップを先読みする。
  const nearbyTown = areaMaps?.field === mapKey ? areaMaps.town : undefined;
  if (nearbyTown && !scene.cache.tilemap.exists(nearbyTown)) {
    scene.load.tilemapTiledJSON(nearbyTown, `${base}/maps/${nearbyTown}.json`, {
      responseType: 'text',
      timeout: nearbyTownTimeout,
    });
  }
}
