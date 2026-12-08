import Phaser from 'phaser';
import { queueAomoriOrchardArt } from '../../rendering/overworld/aomoriOrchardArt';
import { preloadRealWorldLandmarks } from './realWorldLandmarks';

export const WORLD_MAP_KEY = 'worldmap';

interface StartupMaps {
  mapKey: string;
  controller: AbortController;
  tilemap?: object;
  worldmap?: object;
}

let startupMaps: StartupMaps | undefined;

export function prepareStartupMaps(base: string, mapKey: string): void {
  startupMaps?.controller.abort();
  const controller = new AbortController();
  const prepared: StartupMaps = { mapKey, controller };
  startupMaps = prepared;
  const read = async (path: string) => {
    const response = await fetch(`${base}/${path}`, { signal: controller.signal });
    const data: unknown = response.ok ? await response.json() : undefined;
    return data && typeof data === 'object' && !Array.isArray(data) ? data : undefined;
  };
  // Phaser's normal loader handles errors and any files that are still pending.
  void read(`maps/${mapKey}.json`)
    .then((data) => (prepared.tilemap = data))
    .catch(() => {});
  void read('worldmap.json')
    .then((data) => (prepared.worldmap = data))
    .catch(() => {});
}

export function takeStartupMaps(mapKey: string) {
  const prepared = startupMaps;
  startupMaps = undefined;
  prepared?.controller.abort();
  return {
    tilemap: prepared?.mapKey === mapKey ? prepared.tilemap : undefined,
    worldmap: prepared?.worldmap,
  };
}

export function queueFieldMaps(scene: Phaser.Scene, mapKey: string, baseKey: string): void {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  preloadRealWorldLandmarks(scene, mapKey);
  queueAomoriOrchardArt(scene, mapKey);
  const prepared = takeStartupMaps(mapKey);
  if (prepared.tilemap) {
    scene.cache.tilemap.add(mapKey, { format: Phaser.Tilemaps.Formats.TILED_JSON, data: prepared.tilemap });
  } else scene.load.tilemapTiledJSON(mapKey, `${base}/maps/${mapKey}.json`);
  // 町・ダンジョンでも、ミニマップには県のフィールドを表示する。
  if (baseKey !== mapKey && !scene.cache.tilemap.exists(baseKey))
    scene.load.tilemapTiledJSON(baseKey, `${base}/maps/${baseKey}.json`);
  if (!scene.cache.json.exists(WORLD_MAP_KEY)) {
    if (prepared.worldmap) scene.cache.json.add(WORLD_MAP_KEY, prepared.worldmap);
    else scene.load.json(WORLD_MAP_KEY, `${base}/worldmap.json`);
  }
}
