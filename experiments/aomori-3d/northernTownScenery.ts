import { trunk, crown, needles } from './treeParts';
import { finishBuild } from './finishBuild';
import * as T from 'three';
import { MORIOKA_TORII_FIRST_TILE } from '../../src/shared/moriokaToriiTiles';
import { createRng } from '../../src/core/rng';
import { CITY_ROAD_TILES } from '../../src/shared/cityRoadTiles';
import { townMaps } from './interior/towns';
import { RoomArt } from './interior/art';
import { harbour } from './appleTownScenery';
import { type NorthTown, isCity, hasPort } from './northernTownGround';
import { clockHouse } from './hokkaidoCity';
import { civic } from './ouSouthSites';
import { broadcast, marunouchi } from './tokyoBaySkyline';
import { coast } from './coast';
import { itsukushimaGate } from './chugokuHeritage';
import { dinosaur } from './hokurikuCity';
import { float } from './kantoNorthCity';
import { grove, townCrop, plazaAnimal } from './townGarden';
import { fountain, hotSpringTile, plazaCastle, plazaShrine, plazaPagoda } from './townPlaza';
import { kanto } from './ouNorthCity';
import { train } from './ouNorthScenery';
import { Scenery, clearRoad, stampPlant, PlantBatch } from './scenery';

const leaf = new T.IcosahedronGeometry(0.5, 1);
const pine = new T.ConeGeometry(0.5, 1, 10);
const fruit = new T.DodecahedronGeometry(0.5);
const wood = 0x80523a,
  cream = 0xffedbc,
  slate = 0x465867,
  red = 0xd34833;
const sides = [-1, 1];

function plant(world: Scenery, x: number, z: number, tile: number, h: number) {
  const evergreen = tile === 69 || tile === 70;
  const snow = tile === 70;
  const tree = new RoomArt(world, x, z);
  if (tile === 71 || tile === 73) return grove(tree, tile, h);
  world.put(trunk, wood, x, h * 0.305, z, h * 0.51, h * 0.63, h * 0.51, 0, x - z);
  if (evergreen) {
    for (let i = 0; i < 3; i++) {
      const s = h * (0.69 - 0.123 * i),
        y = (0.44 + i * 0.19) * h;
      world.put(needles, [0x185e47, 0x237954, 0x4d9753][i]!, x, y, z, s, h * 0.47, s, 0, i);
      if (snow) world.put(needles, 0xe2f3f8, x, y + h * 0.081, z, s * 0.9, h * 0.39, s * 0.9, 0, i);
    }
    return;
  }
  const tones =
    tile === 72
      ? [0xd98297, 0xf5a9ac, 0xffdbd6]
      : tile === 171
        ? [0x35844c, 0x63a538, 0xa1c946]
        : [0x317c44, 0x52a13e, 0x87be39];
  world.put(crown, tones[0]!, x, h * 0.53, z, h * 0.66, h * 0.456, h * 0.65);
  for (let i = 0; i < 4; i++) {
    const a = 1.57 * i + x + z * 2.4;
    world.put(
      crown,
      tones[(i % 2) + 1]!,
      x + Math.cos(a) * 0.163 * h,
      h * (0.697 + i * 0.021),
      z + Math.sin(a) * h * 0.152,
      h * 0.436,
      h * 0.43,
      h * 0.436,
      0,
      a,
    );
  }
  if (tile === 31 || (tile >= 74 && tile <= 76))
    for (let n = 0; n < 6; n++) {
      const a = (n * Math.PI) / 3;
      world.put(
        fruit,
        tile === 75 ? 0xff9e82 : tile === 74 ? 0xff9b20 : tile === 76 ? 0xf4da75 : 0xde403a,
        x + 0.32 * h * Math.sin(a),
        h * (0.52 + 0.047 * (n % 3)),
        z + 0.321 * h * Math.cos(a),
        0.15,
        0.153,
        0.148,
      );
    }
}

function streetFixture(art: RoomArt, tile: number) {
  const { box, oval, cylinder } = art;
  if (tile === 23 || tile === 180) {
    box(0xb7744b, 0, 0.145, 0, 0.872, 0.29, 0.442);
    box(0xd99f66, 0, 0.282, 0, 0.926, 0.085, 0.489);
    for (let i = -2; i <= 2; i++) {
      oval(0x598336, i * 0.16, 0.354, 0, 0.226, 0.174, 0.32);
      oval([0xff8d77, 0xffda46, 0xfff7d9][(i + 2) % 3]!, i * 0.16, 0.477, 0.042, 0.136, 0.125, 0.125);
    }
  } else if (tile === 29) {
    for (const s of sides) {
      box(wood, s * 0.326, 0.19, 0, 0.091, 0.38, 0.372);
      box(wood, s * 0.326, 0.487, -0.164, 0.067, 0.415, 0.073);
      box(0xca935b, 0, 0.349, s * 0.1, 0.923, 0.08, 0.176);
    }
    box(0xb67742, 0, 0.61, -0.17, 0.91, 0.207, 0.06);
  } else if (tile === 35 || tile === 179) {
    box(wood, 0, 0.263, 0, 0.86, 0.526, 0.564);
    for (const s of sides) box(wood, s * 0.36, 0.826, 0, 0.061, 0.73, 0.066);
    for (let n = -2; n <= 2; n++) {
      const c = n % 2 ? cream : tile === 35 ? red : 0x328579;
      box(c, n * 0.191, 1.22, 0, 0.192, 0.091, 0.805, 0, 0, 0.15);
      box(c, n * 0.191, 1.11, 0.369, 0.192, 0.145, 0.082);
      oval(0xe99b3c, n * 0.143, 0.561, 0.091, 0.162, 0.143, 0.16);
    }
  } else if (tile === 88 || tile === 89 || tile === 28) {
    const stone = tile === 88;
    cylinder(stone ? 0x928f83 : slate, 0, 0.48, 0, stone ? 0.13 : 0.066, 0.96);
    cylinder(slate, 0, 0.091, 0, 0.195, 0.182, 0.132);
    if (tile === 89) {
      box(wood, 0, 1.199, 0, 0.83, 0.073, 0.085);
      for (const s of sides) {
        oval(red, s * 0.282, 0.969, 0, 0.268, 0.415, 0.26);
        for (const y of [0.778, 1.158]) cylinder(wood, s * 0.282, y, 0, 0.092, 0.045);
        box(0xffce76, s * 0.282, 0.952, 0.128, 0.044, 0.126, 0.021);
      }
    } else {
      box(0xffde80, 0, 1.11, 0, 0.339, 0.332, 0.339);
      for (const s of sides) box(slate, s * 0.165, 1.11, 0.162, 0.044, 0.33, 0.052);
      cylinder(slate, 0, 1.332, 0, 0.34, 0.154, 0.125, 0, 0, 4);
      cylinder(slate, 0, 0.944, 0, 0.284, 0.107, 0.263, 0, 0, 4);
    }
  } else if (tile === 34) {
    for (const s of sides) box(wood, s * 0.299, 0.494, 0, 0.081, 0.987, 0.107);
    box(wood, 0, 0.729, 0, 0.891, 0.612, 0.113);
    box(slate, 0, 1.066, 0, 0.985, 0.111, 0.296);
    for (const s of sides) box(s === 1 ? cream : 0xeeb575, s * 0.177, 0.726, 0.061, 0.275, 0.369, 0.025);
  } else if (tile === 30 || tile === 36) {
    const well = tile === 36;
    cylinder(well ? 0xa89d89 : 0xad6d41, 0, 0.286, 0, well ? 0.442 : 0.313, 0.572);
    for (const y of [0.148, 0.521]) cylinder(well ? 0xdfc69b : slate, 0, y, 0, well ? 0.467 : 0.329, 0.086);
    if (well) cylinder(0x437789, 0, 0.58, 0, 0.341, 0.025);
  } else if (tile === 90) {
    oval(0xf6fbff, 0, 0.318, 0, 0.688, 0.639, 0.683);
    oval(0xf6fbff, 0, 0.826, 0, 0.552, 0.525, 0.526);
    cylinder(red, 0, 0.593, 0, 0.276, 0.12);
    cylinder(slate, 0, 1.116, 0, 0.22, 0.211, 0.179);
    for (const side of sides) oval(0x364453, side * 0.088, 0.839, 0.242, 0.044, 0.05, 0.057);
    oval(0xe98c2d, 0, 0.773, 0.266, 0.08, 0.097, 0.144);
  } else if (tile === 170 || tile === 172) {
    cylinder(slate, 0, 0.733, 0, 0.046, 1.466);
    if (tile === 170) {
      box(slate, 0, 1.351, 0, 0.681, 0.274, 0.203);
      for (const i of [-1, 0, 1])
        oval([0x7ceab7, 0xf5b84c, 0xb04d38][i + 1]!, i * 0.194, 1.351, 0.112, 0.151, 0.151, 0.046);
    } else {
      cylinder(0x386d86, 0, 1.29, 0, 0.229, 0.08, 0.229, Math.PI / 2);
      box(cream, 0, 1.265, 0.047, 0.268, 0.092, 0.034);
      box(0xefe1c9, 0, 0.756, 0, 0.317, 0.437, 0.069);
    }
  } else if (tile === 173 || tile === 174) {
    const post = tile === 174;
    box(post ? 0xb83532 : 0xc74534, 0, 0.625, 0, post ? 0.561 : 0.745, 1.25, 0.534);
    if (post) {
      box(0x782f29, 0, 0.991, 0.26, 0.42, 0.097, 0.043);
      for (const y of [0.671, 0.817]) box(cream, 0, y, 0.278, 0.284, 0.04, 0.021);
      box(cream, 0, 0.57, 0.278, 0.04, 0.229, 0.02);
    } else {
      box(cream, 0, 0.879, 0.277, 0.647, 0.596, 0.05);
      for (let i = 0; i < 8; i++)
        box(
          i % 3 ? 0x48a099 : 0xf79539,
          ((i % 4) - 1.5) * 0.136,
          0.777 + Math.floor(i / 4) * 0.221,
          0.328,
          0.09,
          0.168,
          0.081,
        );
      box(slate, 0, 0.232, 0.272, 0.419, 0.128, 0.036);
    }
  } else if (tile === 175) {
    // Recessed subway stairs, with a blue lintel visible from either pavement.
    box(0x273442, 0, 0.025, 0, 0.94, 0.05, 0.96);
    for (let i = 0; i < 5; i++)
      box(
        [0x394754, 0x4c616f, 0x6c8291, 0x93a8b3, 0xb5c2c6][i]!,
        0,
        0.054 + 0.041 * i,
        (i - 2) * 0.18,
        0.79,
        0.08,
        0.18,
      );
    for (const side of sides) {
      box(0xb4c4ce, side * 0.42, 0.21, 0, 0.102, 0.42, 0.96);
      box(0x28648d, side * 0.42, 0.442, 0, 0.123, 0.065, 0.984);
      box(slate, side * 0.42, 0.81, -0.4, 0.071, 0.83, 0.076);
    }
    box(0x1f71a9, 0, 1.189, -0.4, 0.974, 0.278, 0.119);
    box(cream, 0, 1.215, -0.332, 0.394, 0.11, 0.027);
    for (const side of sides) box(cream, side * 0.112, 1.128, -0.331, 0.051, 0.077, 0.029);
  } else if (tile >= 176 && tile <= 178) {
    const c = tile === 178 ? 0x269674 : tile === 176 ? 0xd13436 : 0x236c9d;
    box(slate, 0, 0.596, 0, 0.111, 1.19, 0.142);
    box(c, 0, 1.162, 0, 0.815, 0.463, 0.117);
    for (const i of [-1, 0, 1]) box(cream, i * 0.181, 1.155, 0.068, 0.124, 0.126, 0.028, 0, Math.PI / 4);
  } else {
    box(wood, 0, 0.254, 0, 0.603, 0.509, 0.588);
    for (const y of [0.101, 0.435]) box(0xb98958, 0, y, 0, 0.656, 0.087, 0.636);
  }
}

// Platform tiles stand above the pavement, with the tactile strip on the track side.
function platform({ box }: RoomArt) {
  box(0x687684, 0, 0.105, 0, 1, 0.21, 1);
  box(0xb2bfc7, 0, 0.23, 0, 0.992, 0.04, 0.98);
  box(0x83919d, 0, 0.255, -0.4375, 1, 0.035, 0.125);
  box(0xe6a62a, 0, 0.255, -0.3, 0.992, 0.021, 0.15);
  for (let i = 0; i < 8; i++) {
    const x = (i + 0.5) / 8 - 0.5;
    for (const z of [-0.33, -0.27]) box(0xffde62, x, 0.273, z, 0.046, 0.018, 0.04);
    if (i % 2 === 0) box(0xe6eef1, x + 0.0625, 0.252, 0, 0.125, 0.016, 0.125);
  }
  box(0xe1e6e6, 0, 0.251, 0.4375, 0.992, 0.053, 0.125);
}

const plinthHeight = 0.25;

export function northernTownScenery(...args: Parameters<typeof prepareNorthernTownScenery>) {
  return finishBuild(prepareNorthernTownScenery(...args));
}

export function* prepareNorthernTownScenery(
  world: Scenery,
  id: NorthTown,
  fixtures: Scenery,
  output = world,
  buildings: T.Box3[] = [],
) {
  const town = townMaps[id],
    { width, height } = town;
  const bg = town.layers.find((l) => l.name === 'background')!.data!;
  const decor = town.layers.find((l) => l.name === 'decor')!.data!;
  const roads = [5, 15, 164, 165, ...Object.values(CITY_ROAD_TILES)];
  const isRoad = (x: number, z: number) => x >= 0 && x < width && roads.includes(bg[z * width + x]!);
  const trees: { tree: Scenery; x: number; z: number }[] = [];
  const rng = createRng(id + '-town:decor');
  const place = (model: T.Group, x: number, z: number, w: number, h: number, d: number, y = 0) => {
    const bb = new T.Box3().setFromObject(model);
    const size = bb.getSize(new T.Vector3()),
      centre = bb.getCenter(new T.Vector3());
    const scale = new T.Vector3(w / size.x, h / size.y, d / size.z);
    model.scale.multiply(scale);
    model.position.add(new T.Vector3(x - centre.x * scale.x, y - bb.min.y * scale.y, z - centre.z * scale.z));
    buildings.push(new T.Box3().setFromObject(model));
    world.model(model);
  };
  for (const [i, tile] of bg.entries()) {
    if (i % (width * 4) === 0) yield;
    if (tile === 94) harbour(world, 94, i % width, Math.floor(i / width));
    if (tile === 112) place(itsukushimaGate(), i % width, Math.floor(i / width), 1.63, 1.43, 0.861, -0.218);
    if (tile === 95) hotSpringTile(new RoomArt(world, i % width, Math.floor(i / width)), bg, width, i);
    if (tile === 183) platform(new RoomArt(world, i % width, Math.floor(i / width)));
  }
  for (const [i, tile] of decor.entries()) {
    if (i % width === 0) yield;
    if (!tile) continue;
    const x = i % width,
      z = Math.floor(i / width);
    const art = new RoomArt(world, x, z);
    // Keep the stepped shape of the castle and the full five-row pagoda footprint.
    if (
      (tile >= 97 && tile <= 101) ||
      tile === 65 ||
      tile === 66 ||
      (tile >= 105 && tile <= 111) ||
      (tile >= 113 && tile <= 146)
    ) {
      art.box(0x665f59, 0, 0.09, 0, 1, 0.18, 1);
      art.box((x + z) % 2 ? 0xa39784 : 0xb2a895, 0, 0.215, 0, 0.978, 0.07, 0.978);
    }
    if (tile === 22 || tile === 93) harbour(world, tile, x, z);
    else if (tile === 33) {
      const hedge = new Scenery();
      hedge.put(leaf, 0x538c43, x, 0.351, z, 0.997, 0.767, 0.943);
      trees.push({ tree: hedge, x, z });
    } else if (tile >= 24 && tile <= 27) {
      if (tile === 24) fountain(new RoomArt(fixtures, x + 0.5, z + 0.5));
    } else if (tile === 91 || tile === 92)
      plazaAnimal(new RoomArt(fixtures, x, z), tile === 91, x < width / 2 ? 1 : -1);
    else if ([31, 32, 69, 70, 71, 72, 73, 74, 75, 76, 171].includes(tile)) {
      const h =
        tile === 171 ? 1.13 : (tile >= 74 && tile <= 76) || tile === 31 ? 1.4 : 1.54 + rng.next() * 0.69;
      const tree = new Scenery();
      plant(tree, x, z, tile, h);
      trees.push({ tree: clearRoad(tree, x, z, isRoad), x, z });
    } else if (tile === 78) {
      for (let k = -1; k <= 1; k++)
        for (const s of sides) {
          world.put(
            fruit,
            k ? 0xf3c14f : 0xeeb843,
            x + 0.285 * k,
            0.298,
            z + s * 0.205,
            0.141,
            0.288,
            0.16,
            0.44 * s,
          );
          world.put(pine, 0x929c36, x + 0.285 * k, 0.157, z + s * 0.205, 0.212, 0.356, 0.231);
        }
    } else if (tile === 77 || (tile >= 79 && tile <= 87)) {
      townCrop(new RoomArt(fixtures, x, z), x, z, tile);
    } else if (tile === 96) {
      for (let j = 0; j < 4; j++)
        art.oval(
          j % 2 ? 0x879292 : 0xae9e87,
          0.304 * Math.cos(j * 1.57),
          0.13,
          0.31 * Math.sin(j * 1.57),
          0.373,
          0.301,
          0.356,
        );
      art.cylinder(0x78c3c3, 0, 0.126, 0, 0.346, 0.112);
      for (let j = 0; j < 3; j++)
        art.oval(
          0xeef1d9,
          0.081 * Math.sin(x + j * 2),
          0.363 + j * 0.172,
          0,
          0.121 + j * 0.054,
          0.186,
          0.116,
        );
    } else if (tile === 109)
      place(
        coast(id === 'chiba' ? 'aomori-shiriyazaki' : 'aomori-oma-lighthouse')!,
        x,
        z + 1,
        1.21,
        3.05,
        2.13,
        plinthHeight,
      );
    else if (tile === 113) place(broadcast(false), x + 0.5, z + 2, 2.024, 5.544, 2.247, plinthHeight);
    else if (tile === 133) place(dinosaur(false), x + 0.5, z + 0.5, 2.066, 1.83, 1.968, plinthHeight);
    else if (tile === 123) place(clockHouse(), x + 0.5, z + 1, 2.28, 2.9, 2.56, plinthHeight);
    else if (tile === 129)
      place(
        id === 'akita' ? kanto() : float(),
        x + 0.5,
        z + 0.5,
        1.984,
        id === 'akita' ? 3.4 : 2.58,
        1.786,
        plinthHeight,
      );
    else if (tile === 137) place(plazaPagoda(id), x + 0.5, z + 2, 2.053, 4.52, 2.75, plinthHeight);
    else if (tile === 65 && decor[i - 1] !== 65 && decor[i - width] !== 65)
      place(plazaShrine(id), x + 1.5, z + 1, 3.88, 2.672, 2.83, plinthHeight);
    else if (tile === MORIOKA_TORII_FIRST_TILE) {
      for (const dx of [0, 4]) {
        art.box(slate, dx, 0.11, 1, 0.65, 0.22, 0.65);
        art.cylinder(red, dx, 1.25, 1, 0.19, 2.5, 0.15);
      }
      art.box(red, 2, 2.09, 1, 4.72, 0.15, 0.2);
      art.box(red, 2, 2.52, 1, 4.87, 0.22, 0.24);
      art.box(slate, 2, 2.69, 1, 5, 0.13, 0.29);
      art.box(0xc29b53, 2, 2.31, 1.1, 0.39, 0.41, 0.11);
    } else if (tile === 105) {
      for (const s of sides) art.cylinder(red, 0.5 + s * 0.65, 0.862, 0.49, 0.094, 1.724, 0.077);
      art.box(red, 0.5, 1.31, 0.49, 1.81, 0.114, 0.151);
      art.box(red, 0.5, 1.68, 0.49, 1.959, 0.146, 0.15);
      art.box(slate, 0.5, 1.794, 0.49, 2.056, 0.106, 0.174);
    } else if ((tile === 98 || tile === 66) && decor[i - 1] !== tile && decor[i + width] === tile) {
      const model = plazaCastle(id);
      place(model, x + 0.5, z + 2.165, 4.26, 3.71, 3.95, plinthHeight);
    } else if (tile === 208)
      place(id === 'tokyo' ? marunouchi() : civic('station'), x + 1, z + 0.5, 2.98, 1.992, 2.03);
    else if (tile === 214)
      place(train(id === 'miyagi' ? 'express' : 'local'), x + 0.5, z, 2.025, 0.832, 0.845);
    else if ((tile < 96 && tile !== 65) || (tile >= 170 && tile <= 180))
      streetFixture(new RoomArt(fixtures, x, z), tile);
  }
  const plants = new PlantBatch();
  // Plaza buildings can appear after their trees in map order.
  for (const { tree, x, z } of trees) stampPlant(plants, tree, x, z, buildings);
  // The original solid outer ring ends behind the player camera. Fill the visible horizon, keeping the south exit open.
  if (!isCity(id)) {
    const tree = decor.find((t) => t === 32 || (t >= 69 && t <= 73)) ?? 32;
    const seaside = hasPort(id);
    for (let z = seaside ? 2 : -9; z < height + 11; z += 1.58) {
      yield;
      for (let x = -11; x < width + 11; x += 1.59) {
        if (
          (x > -1.66 && x < width + 0.75 && z > -1.61 && z < height + 0.55) ||
          (Math.abs(x - (width - 1) / 2) < 2.5 && z >= height) ||
          rng.chance(0.17)
        )
          continue;
        if (seaside && x < 0) continue;
        const outer = new Scenery();
        plant(outer, x + rng.next() * 0.59, z + rng.next() * 0.51, tree, 1.68 + rng.next() * 1.68);
        plants.stamp(outer);
      }
    }
  }
  yield* plants.emitSteps(output);
}
