import type Phaser from 'phaser';
import { townView } from '../../rendering/overworld/townView';
import { buildTownViewTexture, TOWN_VIEW_TEXTURE } from '../../rendering/overworld/townViewArt';
import { townTrees } from '../../rendering/overworld/townTrees';
import { buildTownTreeTexture } from '../../rendering/overworld/townTreeArt';

type Tilemap = Phaser.Tilemaps.Tilemap;
interface TownLayers {
  map: Tilemap;
  view?: Tilemap;
  decor?: Tilemap;
  trees: ReturnType<typeof townTrees>;
}

// Retain one town for this scene. Its display objects are attached on entry.
const upcoming = new WeakMap<Phaser.Scene, { source: unknown; key: string; layers: TownLayers }>();

function displayMap(scene: Phaser.Scene, base: Tilemap, name: string, indices: number[]): Tilemap {
  const data = Array.from({ length: base.height }, (_, y) =>
    indices.slice(y * base.width, (y + 1) * base.width),
  );
  const map = scene.make.tilemap({ data, tileWidth: base.tileWidth, tileHeight: base.tileHeight });
  map.layers[0]!.name = name;
  return map;
}

function prepareTown(scene: Phaser.Scene, key: string): TownLayers {
  const map = scene.make.tilemap({ key });
  const ids = (name: string) => map.getLayer(name)?.data.flatMap((row) => row.map((tile) => tile.index));
  const decor = ids('decor');
  const background = ids('background');
  const view = background && townView(background, map.width, map.height, decor);
  const trees = decor ? townTrees(decor, map.width) : [];
  if (decor) for (const tree of trees) decor[tree.index] = -1;
  return {
    map,
    view: view && displayMap(scene, map, 'town-view', view),
    decor: decor && trees.length ? displayMap(scene, map, 'town-decor', decor) : undefined,
    trees,
  };
}

export function prepareNearbyTown(scene: Phaser.Scene, key: string): void {
  const source = scene.cache.tilemap.get(key);
  const next = upcoming.get(scene);
  if (!source || (next?.key === key && next.source === source)) return;
  try {
    upcoming.set(scene, { source, key, layers: prepareTown(scene, key) });
  } catch (error) {
    // The field can still start; normal town entry will try the map again.
    console.warn('[Overworld] Could not prepare nearby town', key, error);
  }
}

export function takeTownLayers(scene: Phaser.Scene, key: string): TownLayers {
  const next = upcoming.get(scene);
  if (next?.key !== key || next.source !== scene.cache.tilemap.get(key)) return prepareTown(scene, key);
  upcoming.delete(scene);
  return next.layers;
}

function attachLayer(scene: Phaser.Scene, map: Tilemap, texture: string, firstId: number): boolean {
  const tiles = map.addTilesetImage(texture, texture, map.tileWidth, map.tileHeight, 0, 0, firstId);
  if (!tiles || !map.createLayer(0, tiles, 0, 0)) {
    map.destroy();
    return false;
  }
  scene.events.once('shutdown', () => map.destroy());
  return true;
}

/** Attach background detail, then depth-sorted decor. False retains the original decor layer. */
export function presentTownLayers(scene: Phaser.Scene, { view, decor, trees }: TownLayers): boolean {
  if (view) {
    buildTownViewTexture(scene);
    attachLayer(scene, view, TOWN_VIEW_TEXTURE, 0);
  }
  if (!decor || !attachLayer(scene, decor, 'overworld-tiles', 1)) return false;
  buildTownTreeTexture(scene);
  const shadows = scene.add.graphics().setDepth(1).fillStyle(0x1f5a2e, 0.3);
  for (const tree of trees) {
    shadows.fillEllipse(tree.x, tree.y, 8, 2);
    scene.add.image(tree.x, tree.y, tree.texture).setOrigin(0.5, 1).setDepth(tree.depth);
  }
  return true;
}
