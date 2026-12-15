import type Phaser from 'phaser';
import { queueAomoriOrchardArt } from '../../rendering/overworld/aomoriOrchardArt';
import { preloadRealWorldLandmarks } from './realWorldLandmarks';
import { WORLD_MAP_KEY } from './startupMaps';
export { WORLD_MAP_KEY } from './startupMaps';

export function queueFieldMaps(scene: Phaser.Scene, mapKey: string, baseKey: string): void {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  preloadRealWorldLandmarks(scene, mapKey);
  queueAomoriOrchardArt(scene, mapKey);
  if (!scene.cache.tilemap.exists(mapKey)) scene.load.tilemapTiledJSON(mapKey, `${base}/maps/${mapKey}.json`);
  // 町・ダンジョンでも、ミニマップには県のフィールドを表示する。
  if (baseKey !== mapKey && !scene.cache.tilemap.exists(baseKey))
    scene.load.tilemapTiledJSON(baseKey, `${base}/maps/${baseKey}.json`);
  if (!scene.cache.json.exists(WORLD_MAP_KEY)) scene.load.json(WORLD_MAP_KEY, `${base}/worldmap.json`);
}
