import * as T from 'three';
import town from '../../maps/aomori-town.json';
import { TOWN_ROOFS } from '../../src/rendering/overworld/townView';
import { createCottage } from './cottage';
import { orchardTree, Scenery } from './scenery';

const box = new T.BoxGeometry();
const leaf = new T.DodecahedronGeometry();
const plank = 0x97603e;
const cinnabar = 0xca4933;
const cream = 0xffe4b4;
const roofIds = new Set<number>(TOWN_ROOFS);
const walls = new Set([19, 20, 21]);

/** Decorate the original walkable map in the field renderer's tile coordinates. */
export function buildAppleTown(world: Scenery) {
  const tiles = town.layers.find((layer) => layer.name === 'background')?.data ?? [];
  const decorations = town.layers.find((layer) => layer.name === 'decor')?.data ?? [];
  const { width, height } = town;
  const ground = new Scenery();
  const house = new Scenery();
  house.model(createCottage());
  const apple = orchardTree(0);
  const transform = new T.Matrix4();
  const size = new T.Vector3();
  const position = new T.Vector3();
  const rotation = new T.Quaternion();
  const stamp = (model: Scenery, x: number, z: number, w: number, h: number, d: number) =>
    world.stamp(model, transform.compose(position.set(x, 0, z), rotation, size.set(w, h, d)));

  tiles.forEach((id, i) => {
    const x = i % width;
    const z = Math.floor(i / width);
    const color = id === 3 ? 0x438fb3 : id === 5 || id === 15 ? 0xe2ba81 : id === 94 ? 0xaa7550 : 0x86b64f;
    ground.put(box, color, x, -0.09, z, 1, 0.18, 1);
    if (!roofIds.has(id) || (x > 0 && tiles[i - 1] === id) || tiles[i - width] === id) return;

    let w = 1;
    while (x + w < width && tiles[i + w] === id) w++;
    let end = z + 1;
    while (end < height && tiles[end * width + x] === id) end++;
    while (end < height && walls.has(tiles[end * width + x]!)) end++;
    stamp(house, x + (w - 1) / 2, (z + end - 1) / 2, w / 5.35, 1.06, (end - z) / 3.12);
  });

  decorations.forEach((id, i) => {
    if (!id) return;
    const x = i % width;
    const z = Math.floor(i / width);
    const put = (color: number, dx: number, y: number, dz: number, w: number, h: number, d: number) =>
      world.put(box, color, x + dx, y, z + dz, w, h, d);
    if (id === 31) {
      stamp(apple, x, z, 0.44, 0.48, 0.44);
    } else if (id === 32 || id === 33) {
      const h = id === 32 ? 0.9 : 0.38;
      put(plank, 0, h / 2, 0, 0.17, h, 0.17);
      world.put(leaf, 0x588835, x, h + 0.19, z, 0.52, h * 0.75, 0.5);
      world.put(leaf, 0x79a645, x - 0.15, h + 0.36, z, 0.38, h * 0.52, 0.4);
    } else if (id === 35 || id === 36) {
      put(id === 36 ? 0x777e79 : plank, 0, 0.23, 0, 0.92, 0.46, 0.69);
      for (const side of [-1, 1]) put(plank, side * 0.37, 0.64, 0.21, 0.07, 1.2, 0.07);
      for (let n = -2; n <= 2; n++)
        put(id === 35 && n % 2 ? cream : cinnabar, n * 0.2, 1.25, 0, 0.2, 0.1, 0.88);
    } else if (id === 89) {
      put(plank, 0, 0.56, 0, 0.095, 1.12, 0.095);
      put(plank, 0, 1.09, 0, 0.87, 0.07, 0.08);
      for (const side of [-1, 1]) put(cinnabar, side * 0.31, 0.88, 0, 0.22, 0.33, 0.22);
    } else {
      const h = id === 34 ? 0.85 : 0.24;
      put(plank, 0, h / 2, 0, 0.83, h, 0.46);
      if (id === 23) {
        [0xf191a9, 0xffcf69, 0xfff1ce].forEach((color, n) => {
          world.put(leaf, color, x + (n - 1) * 0.23, 0.38, z, 0.13, 0.16, 0.13);
        });
      }
    }
  });

  const material = new T.MeshLambertMaterial();
  const surface = ground.finish(material);
  surface.children.forEach((mesh) => (mesh.castShadow = false));
  return { ground: surface, material };
}
