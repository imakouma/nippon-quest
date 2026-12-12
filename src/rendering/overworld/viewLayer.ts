import Phaser from 'phaser';
import type { TerrainElevation } from '../../core/world/terrainElevation';
import { NQ } from '../palette';
import { addSheet } from '../sheet';
import { buildElevationView } from './elevationView';
import { buildEntranceIcons } from './entranceIcons';
import { overworldView, VIEW } from './overworldView';
import { oceanTextureTile, startOceanMotion } from './oceanMotion';
import { addTerrainMesh } from './terrainMesh';
import { buildViewTexture, VIEW_COLS } from './viewTiles';
import { aomoriGroundAtlas } from './aomoriOrchardArt';
import { aomoriFacePixels } from './terrainFaceMaterial';

/** Tiledのbackgroundを保ったまま、フィールド用の見た目レイヤーをSceneへ重ねる。 */
const FACE_TEXTURE = 'overworld-elevation-cliff';

function faceColor(x: number, y: number, height: number): string {
  if (y === 0) return NQ.bark;
  if (y === height - 1) return NQ.night;
  return (x + Math.floor(y / 3) * 5) % 7 === 0 ? NQ.brown : NQ.tan;
}

function buildFaceTexture(scene: Phaser.Scene, key: string, detailed: boolean): void {
  if (scene.textures.exists(key)) return;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 16;
  const context = canvas.getContext('2d')!;
  const surface = aomoriFacePixels('south', 'single');
  for (let frame = 0; frame < 4; frame++) {
    const height = (frame + 1) * 4;
    const left = frame * 16;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < 16; x++) {
        context.fillStyle = detailed
          ? surface[Math.floor((y * 4) / height) * 16 + x]!
          : faceColor(x, y, height);
        context.fillRect(left + x, y, 1, 1);
      }
    }
  }
  addSheet(scene.textures, key, canvas, 16, 16);
}

export function addOverworldViewLayer(
  scene: Phaser.Scene,
  map: Phaser.Tilemaps.Tilemap,
  tileSize: number,
  elevation: TerrainElevation = {
    width: map.width,
    height: map.height,
    tiles: Array<number>(map.width * map.height).fill(0),
  },
  grassRoad = false,
): boolean {
  buildViewTexture(scene);
  buildEntranceIcons(scene);
  const background = map.getLayer('background');
  if (!background) return false;
  const blockedTiles =
    map.getLayer('collision')?.data.flatMap((row) => row.map((tile) => tile.index > 0)) ?? [];
  const base = 'overworld-view';
  const webgl = scene.game.renderer.type === Phaser.WEBGL;
  const ground = grassRoad ? aomoriGroundAtlas(scene, base, VIEW_COLS, webgl ? 32 : 16) : base;
  const ids = overworldView(
    background.data.flatMap((row) => row.map((tile) => tile.index)),
    map.width,
    map.height,
    grassRoad,
    ground !== base,
  );
  if (addTerrainMesh(scene, ids, elevation, tileSize, blockedTiles, ground, grassRoad)) return true;
  if (ids.some((tile) => tile >= VIEW.WATER && tile <= VIEW.WATER_GLINT))
    startOceanMotion(scene, undefined, ground);
  const faceKey = ground !== base ? `${FACE_TEXTURE}-aomori` : FACE_TEXTURE;
  buildFaceTexture(scene, faceKey, ground !== base);
  const viewMap = scene.make.tilemap({
    tileWidth: tileSize,
    tileHeight: tileSize,
    width: map.width,
    height: map.height,
  });
  const tiles = viewMap.addTilesetImage('overworld-view', ground, tileSize, tileSize, 0, 0, 0);
  if (!tiles) {
    viewMap.destroy();
    return false;
  }
  const animatedIds = ids.map((tile, index) =>
    oceanTextureTile(tile, index % map.width, Math.floor(index / map.width)),
  );
  const view = buildElevationView(animatedIds, elevation, tileSize);
  for (const band of view.bands) {
    const layer = viewMap.createBlankLayer(`view-${band.elevation}`, tiles, 0, band.offsetY);
    if (!layer) continue;
    const rows = Array.from({ length: map.height }, (_, y) =>
      band.tiles.slice(y * map.width, (y + 1) * map.width),
    );
    layer.putTilesAt(rows, 0, 0);
  }
  for (const face of view.faces)
    scene.add
      .image(face.x, face.y, faceKey, face.height / 4 - 1)
      .setOrigin(0, 0)
      .setDepth(0);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => viewMap.destroy());
  return true;
}
