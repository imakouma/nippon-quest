import * as T from 'three';
import { Scenery } from './scenery';
import { createCottage } from './cottage';
import { sendaiShopfront } from './sendaiShopfronts';
import { akitaShopfront } from './akitaShopfronts';
import { yamagataShopfront } from './yamagataShopfronts';
import { fukushimaShopfront } from './fukushimaShopfronts';
import { moriokaShopfront } from './moriokaShopfronts';
import type { AddTownBuilding } from './townRoadMask';
import { townShopfront } from './townShopfronts';
import { RoomArt } from './interior/art';
import { townMaps } from './interior/towns';
import { townPlan } from './interior/plan';
import { northernGround, isCity, type NorthTown } from './northernTownGround';
import { prepareNorthernTownScenery } from './northernTownScenery';
import { finishBuild } from './finishBuild';

const shopfronts: Partial<Record<NorthTown, typeof akitaShopfront>> = {
  akita: akitaShopfront,
  yamagata: yamagataShopfront,
  fukushima: fukushimaShopfront,
};
const accents: Record<string, number> = { shop: 0xd75238, inn: 0x385a8c, smith: 0x343c4b, barber: 0x258d8b };
// Glass, brick, white stucco and brushed steel follow the four tower tile sheets.
const profiles: Record<number, readonly [number, number, number]> = {
  184: [0x518fa7, 0x245779, 0x669eb0],
  190: [0xb96948, 0x624843, 0xd59471],
  196: [0xeee6d2, 0x73828a, 0xd5d0bd],
  202: [0x9faab8, 0x434e67, 0x71839a],
};
const shopColours: Partial<Record<NorthTown, number>> = {
  hokkaido: 184,
  miyagi: 190,
  saitama: 190,
  chiba: 184,
  tokyo: 202,
  kanagawa: 184,
  aichi: 196,
  osaka: 190,
  hyogo: 196,
  fukuoka: 190,
};
const roofs: Record<number, Parameters<typeof createCottage>[0]> = {
  6: 'fukushima',
  16: 'iwate',
  17: 'miyagi',
  18: 'akita',
  65: 'ibaraki',
  66: 'fukushima',
  67: 'iwate',
  68: 'akita',
};
const roofTrim: Record<number, number> = {
  6: 0x855739,
  16: 0x365475,
  17: 0x277a6a,
  18: 0x883934,
  65: 0x394459,
  66: 0xc54529,
  67: 0xb5d4df,
  68: 0x956136,
};

// A raised enamel pictogram is readable from either of the two approach distances.
function tradeSign({ box, oval }: RoomArt, role: string) {
  const accent = accents[role];
  if (!accent) return;
  const ivory = 0xffefc9;
  box(0x644428, 0, 0, -0.036, 0.933, 0.686, 0.126);
  box(0xf3cb79, 0, 0, 0.024, 0.887, 0.634, 0.046);
  box(accent, 0, 0, 0.052, 0.818, 0.566, 0.041);
  if (role === 'barber') {
    for (const s of [-1, 1]) {
      oval(ivory, s * 0.108, -0.117, 0.08, 0.169, 0.177, 0.048);
      oval(accent, s * 0.108, -0.117, 0.105, 0.082, 0.087, 0.027);
      box(ivory, s * 0.039, 0.076, 0.083, 0.038, 0.344, 0.034, 0, -s * 0.495);
    }
  } else if (role === 'inn') {
    oval(ivory, -0.048, 0.001, 0.084, 0.426, 0.421, 0.045);
    oval(accent, 0.037, 0.058, 0.112, 0.357, 0.35, 0.028);
    box(ivory, 0.175, 0.057, 0.129, 0.079, 0.082, 0.027, 0, Math.PI / 4);
  } else if (role === 'smith') {
    box(0xfccd66, -0.029, -0.053, 0.087, 0.076, 0.339, 0.041, 0, -0.414);
    box(ivory, 0.051, 0.098, 0.092, 0.377, 0.131, 0.048, 0, -0.414);
  } else {
    box(ivory, 0, -0.067, 0.085, 0.357, 0.188, 0.036);
    box(0xfacd72, 0, 0.041, 0.09, 0.454, 0.074, 0.047);
    for (const s of [-1, 1]) box(ivory, s * 0.091, 0.125, 0.087, 0.037, 0.183, 0.032, 0, s * 0.887);
  }
}

// One volume per original building, with its entrance offset to the map's door tile.
function cityBlock(a: RoomArt, id: NorthTown, w: number, d: number, style: number, shop?: string) {
  const { box, cylinder } = a;
  const [wall, trim, edge] = profiles[style] ?? profiles[shopColours[id] ?? 184]!;
  const h = shop ? (d < 3 ? 2.12 : 3.19) : Math.min(3.35, 1.57 + d * 0.24);
  const sides = [-1, 1],
    front = d / 2 - 0.09;
  box(0x6c6562, 0, 0.14, 0, w - 0.04, 0.28, d - 0.08);
  box(wall, 0, h / 2, 0, w - 0.15, h, d - 0.2);
  box(trim, 0, h - 0.025, 0, w - 0.035, 0.146, d - 0.038);
  box(0xc8ced0, 0, h + 0.06, 0, w - 0.05, 0.072, d - 0.06);
  box(0x92a0a3, 0, h + 0.11, 0, w - 0.24, 0.041, d - 0.23);
  // Rooftop vent, louvers, parapet and a glazed plant room.
  box(edge, -w * 0.2, h + 0.26, -d * 0.19, w * 0.36, 0.32, 0.52);
  box(0xe5e9de, -w * 0.2, h + 0.44, -d * 0.19, w * 0.36 + 0.065, 0.055, 0.58);
  for (let i = -1; i <= 1; i++)
    box(trim, -w * 0.2 + i * 0.115, h + 0.27, -d * 0.19 + 0.267, 0.057, 0.174, 0.021);
  cylinder(0x859096, w * 0.27, h + 0.21, -d * 0.23, 0.22, 0.17);
  cylinder(0xc2c6c4, w * 0.27, h + 0.31, -d * 0.23, 0.239, 0.05);
  const height = shop ? 1.56 : 0.3;
  const rows = Math.round((h - height) / 0.72);
  for (const side of sides) {
    for (let i = 0; i < rows; i++) {
      const y = height + ((h - height) * (i + 0.5)) / rows;
      const glass = style === 202 ? (i % 2 ? 0x617790 : 0x4b627e) : i % 2 ? 0x5a94ad : 0x4785a6;
      for (let j = 0; j < w; j++) {
        const x = j - (w - 1) / 2;
        box(trim, x, y, side * front, 0.78, 0.53, 0.059);
        box(glass, x, y, side * (front + 0.027), 0.68, 0.443, 0.038);
        box(0xb7dfe1, x, y + 0.11, side * (front + 0.045), 0.68, 0.166, 0.019);
      }
      for (let j = 0; j < d; j++) box(glass, side * (w / 2 - 0.067), y, j - (d - 1) / 2, 0.044, 0.471, 0.719);
    }
    if (shop) {
      for (let j = 0; j < w; j++) {
        const x = j - (w - 1) / 2;
        const door = side === 1 && j === 2;
        box(door ? 0x392f30 : trim, x, 0.792, side * front, 0.929, 1.456, 0.09);
        box(door ? 0x955835 : 0x46738a, x, 0.737, side * (front + 0.05), 0.801, 1.238, 0.025);
        box(0xa0d0d6, x, 0.981, side * (front + 0.071), 0.707, 0.569, 0.022);
        if (door) {
          box(0xffd273, x + 0.286, 0.562, front + 0.084, 0.056, 0.191, 0.038);
          box(0xecd7b3, x, 0.071, front + 0.055, 0.95, 0.142, 0.134);
        } else box(wall, x, 0.794, side * (front + 0.087), 0.053, 1.39, 0.02);
      }
    }
  }
  if (shop) {
    const accent = accents[shop] ?? 0x537c67;
    for (let j = 0; j < 11; j++)
      box(j % 2 ? 0xffebbb : accent, (j - 5) * 0.338, 1.514, front - 0.083, 0.342, 0.122, 0.438, 0, 0, 0.3);
    box(0xffe7ae, 0.5, 1.893, front, 0.965, 0.335, 0.129);
    box(accent, 0.5, 1.893, front + 0.078, 0.896, 0.258, 0.051);
    for (const s of sides)
      box(0xffefb5, 0.5 + s * 0.15, 1.894, front + 0.108, 0.157, 0.156, 0.035, 0, Math.PI / 4);
  }
}

export function northernBuildings(scene: Scenery, id: NorthTown) {
  return finishBuild(prepareNorthernBuildings(scene, id));
}

function* prepareNorthernBuildings(scene: Scenery, id: NorthTown, add?: AddTownBuilding) {
  const bounds: T.Box3[] = [];
  const identity = new T.Matrix4();
  function place(model: Scenery) {
    const box = model.bounds();
    bounds.push(box);
    if (add) add(model, box);
    else scene.stamp(model, identity);
  }
  const map = townMaps[id];
  const { width, height } = map;
  const bg = map.layers.find((l) => l.name === 'background')!.data!;
  const shops = townPlan(id).homes;
  const city = isCity(id);
  const shopfront = shopfronts[id];
  const models = new Map<number, Scenery>();
  for (const house of shops) {
    yield;
    const world = new Scenery();
    const { x, z, role } = house;
    const i = z * width + x;
    let cityDepth = 2;
    if (city) {
      while (bg[i - (cityDepth - 1) * width] === 216) cityDepth++;
      const sendai = id === 'miyagi' && sendaiShopfront(house, cityDepth);
      if (sendai) {
        world.model(sendai);
        place(world);
        continue;
      }
    }
    const regional = shopfront?.(house) ?? (id === 'iwate' && moriokaShopfront(house, bg, width));
    const trim = city ? profiles[shopColours[id] ?? 184]![1] : (roofTrim[bg[i - width * 2]!] ?? 0x394459);
    const storefront = regional || townShopfront(house, city ? cityDepth : undefined, trim);
    if (role !== 'home') {
      const signZ = z + (regional ? (shopfront ? 0.31 : 0.406) : 0.35);
      tradeSign(new RoomArt(world, x - 1.34, signZ, regional ? 1.264 : 1.687), role);
    }
    if (storefront) {
      world.model(storefront);
    } else if (city) {
      cityBlock(new RoomArt(world, x - 0.5, z - (cityDepth - 1) / 2), id, 4, cityDepth, 216, role);
    } else {
      // Vary tiles and roof colours using the source GID, not the service role.
      const tile = bg[i - width * 2]!;
      let model = models.get(tile);
      if (!model) {
        model = new Scenery();
        const cottage = createCottage(roofs[tile] ?? 'ibaraki', true);
        if (tile === 67 || tile === 68 || tile === 66)
          cottage.traverse((o) => {
            if (
              o instanceof T.Mesh &&
              o.geometry.type === 'ExtrudeGeometry' &&
              o.position.y > 2 &&
              o.scale.x === 1 &&
              Math.abs(o.rotation.x) > 0.1
            ) {
              o.material = o.material.clone();
              o.material.color.setHex(
                tile === 67
                  ? 0xe2f0fa
                  : tile === 66
                    ? 0xd95634
                    : o.position.x % 0.606 > 0.15
                      ? 0xb5824e
                      : 0xc08a49,
              );
            }
          });
        model.model(cottage);
        models.set(tile, model);
      }
      let depth = 3;
      while (bg[i - depth * width] === tile) depth++;
      const w = bg[i + 3] === 19 || bg[i + 3] === 20 ? 6 : 5;
      const t = new T.Matrix4().makeScale((w - 0.07) / 5.6, 1, (depth - 0.02) / 3.16);
      t.setPosition(x, 0, z - (depth - 1) / 2);
      world.stamp(model, t);
      if (w === 6) {
        const art = new RoomArt(world, x + 2.79, z - 0.36);
        art.box(0x6b4831, 0, 0.331, 0, 1.06, 0.66, 0.85);
        art.box(0xd7a557, 0, 0.68, 0, 1.12, 0.13, 0.966);
        for (let n = -1; n <= 1; n++)
          art.oval(
            role === 'home' ? 0x62a549 : (accents[role] ?? 0xd69a3e),
            0.29 * n,
            0.812,
            0.05,
            0.302,
            0.286,
            0.323,
          );
      }
    }
    place(world);
  }
  if (!city) return bounds;
  for (let i = 0; i < bg.length; i++) {
    if (i % width === 0) yield;
    const tile = bg[i]!,
      x = i % width,
      z = Math.floor(i / width);
    if ((tile === 216 || tile === 217) && (x <= 1 || x >= width - 2 || z <= 1 || z >= height - 2)) {
      const art = new RoomArt(scene, x, z);
      art.box(0x5d6f78, 0, 0.49, 0, 0.999, 0.98, 0.999);
      art.box(0x8b9ea2, 0, 1.01, 0, 0.995, 0.082, 0.997);
      if (x % 2 === 0) art.box(0xb1cad0, 0, 0.56, 0.49, 0.72, 0.32, 0.05);
    }
    if (!profiles[tile]) continue;
    let depth = 2;
    while (bg[i + (depth - 1) * width] === tile + 2) depth++;
    const world = new Scenery();
    cityBlock(new RoomArt(world, x + 0.5, z + (depth - 1) / 2), id, 2, depth, tile);
    place(world);
  }
  return bounds;
}
export function* prepareNorthernTown(
  world: Scenery,
  id: NorthTown,
  fixtures: Scenery,
  add?: AddTownBuilding,
) {
  const bounds = yield* prepareNorthernBuildings(world, id, add);
  yield* prepareNorthernTownScenery(world, id, fixtures, world, bounds);
  yield;
  return yield* northernGround(id);
}
