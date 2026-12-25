import type Phaser from 'phaser';
import type { TerrainElevation } from '../../core/world/terrainElevation';
import { createField3dCamera, projectField3dPoint, type Field3dPoint } from './field3dProjection';
import { overworldView, VIEW } from './overworldView';
import { addTerrainMesh } from './terrainMesh';
import { TOWN_ROOFS } from './townView';
import { buildViewTexture } from './viewTiles';

type Face = { color: number; corners: Field3dPoint[] };
type Model = { x: number; z: number; faces: Face[] };

const timber = 0x885635;
const plaster = 0xf1d8a5;
const foliage = 0x468833;

function shade(color: number, amount: number): number {
  const channel = (shift: number) => Math.round(((color >> shift) & 255) * amount) << shift;
  return channel(16) | channel(8) | channel(0);
}

function face(model: Model, color: number, ...corners: [number, number, number][]): void {
  model.faces.push({
    color,
    corners: corners.map(([x, height, z]) => ({ x: model.x + x, height, z: model.z + z })),
  });
}

function box(
  model: Model,
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  color: number,
  base = 0,
  cap = true,
): void {
  const top = base + h;
  if (cap) face(model, color, [x, top, z], [x + w, top, z], [x + w, top, z + d], [x, top, z + d]);
  face(
    model,
    shade(color, 0.76),
    [x, base, z + d],
    [x + w, base, z + d],
    [x + w, top, z + d],
    [x, top, z + d],
  );
  face(model, color, [x, base, z], [x, base, z + d], [x, top, z + d], [x, top, z]);
  face(model, color, [x + w, base, z], [x + w, base, z + d], [x + w, top, z + d], [x + w, top, z]);
}

function house(
  model: Model,
  width: number,
  depth: number,
  roof: number,
  facade: readonly number[],
  tile: number,
): void {
  box(model, 0, -depth, width, depth, 20, plaster, 0, false);
  const ridge = -depth / 2;
  face(model, roof, [-2, 20, 2], [width + 2, 20, 2], [width + 2, 35, ridge], [-2, 35, ridge]);
  face(
    model,
    shade(roof, 0.8),
    [-2, 20, -depth - 2],
    [width + 2, 20, -depth - 2],
    [width + 2, 35, ridge],
    [-2, 35, ridge],
  );
  for (const x of [-2, width + 2]) face(model, timber, [x, 20, -depth - 2], [x, 20, 2], [x, 35, ridge]);
  facade.forEach((id, i) => {
    box(model, i * tile, 0.1, 2, 1, 19, timber);
    if (id === 21) box(model, i * tile + 2, 0.1, tile - 4, 1, 16, 0x6a382a);
    if (id === 20) box(model, i * tile + 3, 0.1, tile - 6, 1, 7, 0x89c8dd, 7);
  });
}

function prop(model: Model, id: number): void {
  if (id === 32 || id === 33 || id === 31) {
    const tall = id === 32;
    box(model, -1, -1, 3, 3, tall ? 13 : 6, timber);
    box(model, tall ? -6 : -5, -5, tall ? 13 : 10, 10, tall ? 12 : 6, foliage, tall ? 9 : 4);
    box(model, -4, -4, 8, 8, 3, 0x79b747, tall ? 21 : 10);
    if (id === 31) box(model, 1, 4, 3, 2, 3, 0xc94a38, 7);
  } else if (id === 35 || id === 36) {
    box(model, -7, -5, 14, 10, 5, id === 36 ? 0x879292 : timber);
    for (const x of [-6, 5]) box(model, x, 3, 1, 1, 14, timber);
    for (let i = 0; i < 5; i += 1)
      box(model, -7.5 + i * 3, -6, 3, 12, 2, i % 2 && id === 35 ? 0xffe7ba : 0xbd4538, 14);
  } else if (id === 89) {
    box(model, -1, -1, 2, 2, 16, timber);
    box(model, -7, -1, 14, 2, 1, timber, 15);
    for (const x of [-7, 4]) box(model, x, -2, 3, 4, 5, 0xe26039, 10);
  } else {
    const width = id === 22 || id === 29 || id === 34 ? 14 : 9;
    box(model, -width / 2, -3, width, 6, id === 34 ? 12 : 5, id === 93 ? 0x906648 : timber);
    if (id === 23) {
      [0xf2a1b8, 0xffd35a, 0xffe6c1].forEach((color, i) => box(model, -4 + i * 3, -2, 2, 3, 3, color, 5));
    }
  }
}

/** The original town tiles still own passages, entrances and interaction coordinates. */
export function addAppleTown3d(
  scene: Phaser.Scene,
  map: Phaser.Tilemaps.Tilemap,
  elevation: TerrainElevation,
): boolean {
  const background = map.getLayer('background');
  if (!background) return false;
  const tiles = background.data.flatMap((row) => row.map((tile) => tile.index));
  const size = map.tileWidth;
  const ground = overworldView(tiles, map.width, map.height);
  for (const [i, id] of tiles.entries()) {
    if (id === 5 || id === 15 || id === 94) ground[i] = VIEW.SAND + (i % 7 === 0 ? 1 : 0);
    else if (id !== 3) ground[i] = VIEW.GRASS + (i % 11 === 0 ? 1 : 0);
  }
  buildViewTexture(scene);
  if (!addTerrainMesh(scene, ground, elevation, size)) return false;

  const models: Model[] = [];
  for (let y = 0; y < map.height; y += 1) {
    for (let x = 0; x < map.width; x += 1) {
      const id = tiles[y * map.width + x]!;
      if (!TOWN_ROOFS.some((roof) => roof === id)) continue;
      if ((x > 0 && tiles[y * map.width + x - 1] === id) || tiles[(y - 1) * map.width + x] === id) continue;
      let width = 1;
      while (x + width < map.width && tiles[y * map.width + x + width] === id) width += 1;
      let end = y + 1;
      while (end < map.height && tiles[end * map.width + x] === id) end += 1;
      while (end < map.height && [19, 20, 21].includes(tiles[end * map.width + x]!)) end += 1;
      const model: Model = { x: x * size, z: end * size - 2, faces: [] };
      house(
        model,
        width * size,
        (end - y) * size - 2,
        id === 16 ? 0x668950 : id === 18 ? 0xc8954f : 0xaf543d,
        tiles.slice((end - 1) * map.width + x, (end - 1) * map.width + x + width),
        size,
      );
      models.push(model);
    }
  }
  for (const row of map.getLayer('decor')?.data ?? []) {
    for (const tile of row) {
      if (tile.index <= 0) continue;
      const model: Model = { x: (tile.x + 0.5) * size, z: (tile.y + 0.72) * size, faces: [] };
      prop(model, tile.index);
      models.push(model);
    }
  }

  const objects = models.map((model) => ({ model, graphics: scene.add.graphics().setDepth(model.z) }));
  const canvas = scene.game.canvas;
  canvas.dataset.townRenderer = '3d';
  let previousView = '';
  const render = () => {
    const camera = scene.cameras.main;
    const x = camera.scrollX + camera.width / 2;
    const z = camera.scrollY + camera.height / 2;
    const w = camera.width / camera.zoom;
    const h = camera.height / camera.zoom;
    const view = [x, z, w, h].join(',');
    if (view === previousView) return;
    previousView = view;
    const projection = createField3dCamera({ targetX: x, targetZ: z, viewportHeight: h });
    for (const { model, graphics } of objects) {
      const visible = Math.abs(model.x - x) < w * 0.8 + 100 && Math.abs(model.z - z) < h * 0.85 + 100;
      graphics.setVisible(visible);
      if (!visible) continue;
      graphics.clear().setPosition(x, z);
      const faces = model.faces.map(({ color, corners }) => {
        const points = corners.map((corner) => projectField3dPoint(corner, projection));
        return { color, points, depth: points.reduce((sum, point) => sum + point.depth, 0) / points.length };
      });
      for (const { color, points } of faces.sort((a, b) => b.depth - a.depth)) {
        if (points.some((point) => point.depth <= 1)) continue;
        graphics.fillStyle(color).fillPoints(points, true);
      }
    }
  };
  scene.events.on('prerender', render);
  scene.events.once('shutdown', () => {
    scene.events.off('prerender', render);
    delete canvas.dataset.townRenderer;
  });
  return true;
}
