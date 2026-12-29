import type Phaser from 'phaser';
import { terrainElevationFromObjects, type TerrainElevation } from '../../core/world/terrainElevation';
import { buildEntranceIcons } from '../../rendering/overworld/entranceIcons';
import { addRealWorldLandmarks, type RegisterLandmarks } from './realWorldLandmarks';

type PresentedMap = [
  Phaser.Tilemaps.Tilemap,
  TerrainElevation,
  Phaser.Tilemaps.TilemapLayer | null,
  RegisterLandmarks,
];

export function createMapLayers(scene: Phaser.Scene, mapKey: string, tileSize: number): PresentedMap | null {
  const map = scene.make.tilemap({ key: mapKey });
  const elevation = terrainElevationFromObjects(
    map.width,
    map.height,
    tileSize,
    map.getObjectLayer('elevation')?.objects ?? [],
  );
  const tileset = map.addTilesetImage('overworld-tiles', 'overworld-tiles');
  if (!tileset) {
    console.error('[Overworld] タイルセットを読み込めません');
    return null;
  }

  // Tile indices remain the source of truth for encounters, elevation and collisions.
  // The visible landscape is owned exclusively by the 3D renderer.
  map.createLayer('background', tileset, 0, 0)?.setVisible(false);
  if (map.getLayer('decor')) map.createLayer('decor', tileset, 0, 0)?.setVisible(false);
  if (mapKey.endsWith('-field') || mapKey.endsWith('-enclave')) buildEntranceIcons(scene);

  const collision = map.createLayer('collision', tileset, 0, 0);
  collision?.setVisible(false);
  return [
    map,
    elevation,
    collision,
    (...ports) => addRealWorldLandmarks(scene, map, mapKey, elevation, collision, ...ports),
  ];
}
