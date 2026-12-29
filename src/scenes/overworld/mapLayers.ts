import type Phaser from 'phaser';
import { terrainElevationFromObjects, type TerrainElevation } from '../../core/world/terrainElevation';
import { addMoriokaFacades } from '../../rendering/overworld/moriokaFacades';
import { addOverworldViewLayer } from '../../rendering/overworld/viewLayer';
import { addAppleShopfronts } from '../../rendering/overworld/appleShopfronts';
import { buildEntranceIcons } from '../../rendering/overworld/entranceIcons';
import { addRealWorldLandmarks, type RegisterLandmarks } from './realWorldLandmarks';
import type { MapKind } from './geography';
import { presentTownLayers, takeTownLayers } from './townPresentation';

type PresentedMap = [
  Phaser.Tilemaps.Tilemap,
  TerrainElevation,
  Phaser.Tilemaps.TilemapLayer | null,
  RegisterLandmarks,
  () => void,
];

export function createMapLayers(
  scene: Phaser.Scene,
  mapKey: string,
  kind: MapKind,
  tileSize: number,
  deferGround = false,
): PresentedMap | null {
  const town = kind === 'town' ? takeTownLayers(scene, mapKey) : undefined;
  const map = town?.map ?? scene.make.tilemap({ key: mapKey });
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

  const outdoor = kind === 'field' || kind === 'enclave';
  if (outdoor) buildEntranceIcons(scene);
  // Tile data is already available for collisions and events without a display layer.
  const drawGround = () => {
    const background = map.createLayer('background', tileset, 0, 0);
    if (outdoor && addOverworldViewLayer(scene, map, tileSize, elevation, mapKey === 'aomori-field'))
      background?.setVisible(false);
  };
  if (!deferGround) drawGround();
  const hasTownDecor = town && presentTownLayers(scene, town);
  if (map.getLayer('decor') && !hasTownDecor) map.createLayer('decor', tileset, 0, 0);
  if (mapKey === 'aomori-town') addAppleShopfronts(scene, map);

  if (mapKey === 'iwate-town') addMoriokaFacades(scene, map);

  const collision = map.createLayer('collision', tileset, 0, 0);
  collision?.setVisible(map.getLayer('collision')?.visible ?? true);
  return [
    map,
    elevation,
    collision,
    (...ports) => addRealWorldLandmarks(scene, map, mapKey, elevation, collision, ...ports),
    drawGround,
  ];
}
