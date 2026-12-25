import type Phaser from 'phaser';
import { queueAomoriOrchardArt } from '../../rendering/overworld/aomoriOrchardArt';
import { buildTownTreeTexture } from '../../rendering/overworld/townTreeArt';
import { buildTownViewTexture } from '../../rendering/overworld/townViewArt';
import { mapKind } from './geography';
import { preloadRealWorldLandmarks } from './realWorldLandmarks';
import { WORLD_MAP_KEY } from './startupMaps';
import { prepareNearbyTown } from './townPresentation';
import { queueTownNpcSprites } from './townNpcSprites';
export { WORLD_MAP_KEY } from './startupMaps';

const nearbyTownTimeout = 12_000;

export function queueFieldMaps(
  scene: Phaser.Scene,
  mapKey: string,
  baseKey: string,
  areaMaps?: { field: string; town: string },
): void {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  preloadRealWorldLandmarks(scene, mapKey);
  queueAomoriOrchardArt(scene, mapKey);
  if (!scene.cache.tilemap.exists(mapKey)) scene.load.tilemapTiledJSON(mapKey, `${base}/maps/${mapKey}.json`);
  // 町・ダンジョンでも、ミニマップには県のフィールドを表示する。
  if (baseKey !== mapKey && !scene.cache.tilemap.exists(baseKey))
    scene.load.tilemapTiledJSON(baseKey, `${base}/maps/${baseKey}.json`);
  if (!scene.cache.json.exists(WORLD_MAP_KEY)) scene.load.json(WORLD_MAP_KEY, `${base}/worldmap.json`);

  // 町の入口を踏む前に、同じ県のフィールドのロード中に町の共通素材を準備する。
  // 先読みが失敗した素材は町の通常の preload で再びキューに入る。
  const nearbyTown = areaMaps?.field === mapKey ? areaMaps.town : undefined;
  if (nearbyTown) {
    if (!scene.cache.tilemap.exists(nearbyTown))
      scene.load.tilemapTiledJSON(nearbyTown, `${base}/maps/${nearbyTown}.json`, {
        responseType: 'text',
        timeout: nearbyTownTimeout,
      });
    scene.load.once('complete', () => prepareNearbyTown(scene, nearbyTown));
    buildTownViewTexture(scene);
    buildTownTreeTexture(scene);
  }
  queueTownNpcSprites(
    scene,
    Boolean(nearbyTown) || mapKind(mapKey) === 'town',
    nearbyTown ? { responseType: 'blob', timeout: nearbyTownTimeout } : undefined,
  );
}
