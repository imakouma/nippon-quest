import * as T from 'three';
import town from '../../maps/aomori-town.json';
import { TOWN_ROOFS } from '../../src/rendering/overworld/townView';
import { createCottage } from './cottage';
import { Scenery } from './scenery';
import { buildTownGround } from './appleTownGround';
import { addTownLandscape, harbour } from './appleTownScenery';

const box = new T.BoxGeometry();
const leaf = new T.DodecahedronGeometry();
const round = new T.CylinderGeometry(0.5, 0.5, 1, 10);
const plank = 0x97603e;
const cinnabar = 0xca4933;
const cream = 0xffe4b4;
const roofIds = new Set<number>(TOWN_ROOFS);
const walls = new Set([19, 20, 21]);

/** Decorate the original walkable map in the field renderer's tile coordinates. */
export function buildAppleTown(world: Scenery, fixtures: Scenery, plants = world, buildings: T.Box3[] = []) {
  const tiles = town.layers.find((layer) => layer.name === 'background')?.data ?? [];
  const decorations = town.layers.find((layer) => layer.name === 'decor')?.data ?? [];
  const { width, height } = town;

  const house = new Scenery();
  house.model(createCottage());
  const transform = new T.Matrix4();
  const size = new T.Vector3();
  const position = new T.Vector3();
  const rotation = new T.Quaternion();
  const stamp = (model: Scenery, x: number, z: number, w: number, h: number, d: number) => {
    transform.compose(position.set(x, 0, z), rotation, size.set(w, h, d));
    buildings.push(model.bounds().applyMatrix4(transform));
    world.stamp(model, transform);
  };

  tiles.forEach((id, i) => {
    const x = i % width;
    const z = Math.floor(i / width);
    if (id === 94) harbour(world, id, x, z);
    if (!roofIds.has(id) || (x > 0 && tiles[i - 1] === id) || tiles[i - width] === id) return;

    let w = 1;
    while (x + w < width && tiles[i + w] === id) w++;
    let end = z + 1;
    while (end < height && tiles[end * width + x] === id) end++;
    while (end < height && walls.has(tiles[end * width + x]!)) end++;
    stamp(house, x + (w - 1) / 2, (z + end - 1) / 2, w / 5.35, 1.06, (end - z) / 3.12);
  });

  addTownLandscape(world, plants, buildings);
  decorations.forEach((id, i) => {
    if (!id) return;
    const x = i % width;
    const z = Math.floor(i / width);
    const put = (color: number, dx: number, y: number, dz: number, w: number, h: number, d: number) =>
      fixtures.put(box, color, x + dx, y, z + dz, w, h, d);
    if (id === 31 || id === 32 || id === 33) return;
    if (id === 22 || id === 93) {
      harbour(world, id, x, z);
    } else if (id === 35 || id === 36) {
      put(id === 36 ? 0x777e79 : plank, 0, 0.23, 0, 0.92, 0.46, 0.69);
      for (const side of [-1, 1]) put(plank, side * 0.37, 0.64, 0.21, 0.07, 1.2, 0.07);
      for (let n = -2; n <= 2; n++)
        put(id === 35 && n % 2 ? cream : cinnabar, n * 0.2, 1.25, 0, 0.2, 0.1, 0.88);
    } else if (id === 89) {
      put(plank, 0, 0.56, 0, 0.095, 1.12, 0.095);
      put(plank, 0, 1.09, 0, 0.87, 0.07, 0.08);
      for (const side of [-1, 1]) {
        const dx = side * 0.31;
        fixtures.put(leaf, 0xe64627, x + dx, 0.86, z, 0.154, 0.208, 0.154);
        for (const h of [0.675, 1.035]) put(0x573b2e, dx, h, 0, 0.16, 0.06, 0.16);
        put(0xffce65, dx, 0.86, 0.143, 0.069, 0.13, 0.018);
      }
    } else if (id === 29) {
      for (const side of [-1, 1]) {
        put(0x70452d, side * 0.34, 0.16, 0, 0.09, 0.32, 0.36);
        put(0x70452d, side * 0.34, 0.49, -0.16, 0.067, 0.39, 0.066);
        put(0xd09859, 0, 0.344, side * 0.103, 0.94, 0.075, 0.18);
      }
      put(0xc78b50, 0, 0.63, -0.144, 0.96, 0.17, 0.076);
    } else if (id === 34) {
      for (const side of [-1, 1]) put(plank, side * 0.34, 0.49, 0, 0.098, 0.98, 0.1);
      put(plank, 0, 0.74, 0, 0.94, 0.59, 0.1);
      put(0x5a4031, 0, 1.05, 0, 1.07, 0.095, 0.29);
      put(cream, -0.15, 0.73, 0.06, 0.32, 0.38, 0.025);
      put(0xffc268, 0.19, 0.78, 0.06, 0.23, 0.25, 0.025);
    } else if (id === 30) {
      fixtures.put(round, 0xb97339, x, 0.3, z, 0.6, 0.6, 0.6);
      for (const y of [0.12, 0.48]) fixtures.put(round, 0x544941, x, y, z, 0.63, 0.064, 0.63);
    } else {
      put(plank, 0, 0.12, 0, 0.83, 0.24, 0.46);
      if (id === 23) {
        put(0xd69b61, 0, 0.242, 0, 0.9, 0.054, 0.5);
        for (let i = 0; i < 5; i++) {
          const dx = (i - 2) * 0.163;
          fixtures.put(leaf, 0x538d35, x + dx, 0.329, z, 0.136, 0.112, 0.205);
          fixtures.put(
            leaf,
            [0xff8080, 0xffda50, 0xfff7d2][i % 3]!,
            x + dx,
            0.442,
            z + 0.085,
            0.09,
            0.093,
            0.095,
          );
        }
      }
    }
  });

  return buildTownGround();
}
