import { finishBuild } from './finishBuild';
import * as T from 'three';
import town from '../../maps/aomori-town.json';
import { createRng } from '../../src/core/rng';
import { brook, groundLevel, shoreDistance, townRoad } from './appleTownGround';
import { orchardTree, Scenery, clearRoad, stampPlant, PlantBatch } from './scenery';
import { trunk, crown, needles } from './treeParts';

const { width, height } = town;
const rock = new T.DodecahedronGeometry(0.5);
const timber = new T.BoxGeometry();
const post = new T.CylinderGeometry(0.45, 0.5, 1, 8);
const bud = new T.OctahedronGeometry(0.5);
const hull = new T.CylinderGeometry(0.5, 0.34, 1, 10);

export function addTownLandscape(...args: Parameters<typeof prepareTownLandscape>) {
  return finishBuild(prepareTownLandscape(...args));
}

export function* prepareTownLandscape(world: Scenery, output = world, buildings: readonly T.Box3[] = []) {
  const rng = createRng('apple-town:groves');
  const put = world.put.bind(world);
  const plants = new PlantBatch();
  const apples = [0, 1, 2].map(orchardTree);
  const pen = new T.Object3D();
  function apple(x: number, z: number, scale: number) {
    pen.position.set(x, groundLevel(x, z), z);
    pen.scale.setScalar(scale);
    pen.rotation.y = rng.next() * Math.PI * 2;
    pen.updateMatrix();
    const model = new Scenery();
    model.stamp(rng.pick(apples), pen.matrix);
    stampPlant(plants, clearRoad(model, x, z, townRoad), x, z, buildings);
  }

  function tree(x: number, z: number, h: number, evergreen: boolean) {
    const model = new Scenery();
    const put = model.put.bind(model);
    const y = groundLevel(x, z);
    put(trunk, 0x845034, x, y + h * 0.31, z, h * 0.48, h * 0.64, h * 0.48, 0, x + z);
    if (evergreen) {
      for (let i = 0; i < 3; i++) {
        const w = h * (0.65 - i * 0.125);
        put(
          needles,
          [0x1d624b, 0x297c51, 0x539e53][i]!,
          x,
          y + (0.43 + i * 0.19) * h,
          z,
          w,
          0.49 * h,
          w,
          0,
          x + z + i,
        );
      }
    } else {
      const tones = rng.pick([
        [0x38783b, 0x61a83b, 0x91c947],
        [0x246745, 0x409650, 0x75b747],
        [0x537d31, 0x81ab32, 0xb1ce45],
      ]);
      put(crown, tones[0]!, x, y + 0.54 * h, z, h * 0.84, h * 0.56, h * 0.77);
      for (let k = 0; k < 4; k++) {
        const a = 1.57 * k + x + z * 2.4;
        put(
          crown,
          tones[1]!,
          x + 0.19 * h * Math.cos(a),
          y + (0.65 + rng.next() * 0.08) * h,
          z + 0.19 * h * Math.sin(a),
          0.54 * h,
          0.48 * h,
          0.53 * h,
          0,
          a,
        );
      }
      put(crown, tones[2]!, x - 0.06 * h, y + h * 0.85, z, h * 0.55, h * 0.37, h * 0.52);
    }
    stampPlant(plants, clearRoad(model, x, z, townRoad), x, z, buildings);
  }

  function wildflowers(x: number, z: number) {
    const tint = rng.pick([0xfff8d9, 0xffca37, 0xff8e81, 0xfff7cf]);
    for (let k = 0; k < 4; k++) {
      const a = x + rng.next() * 0.56 - 0.28,
        b = z + rng.next() * 0.4 - 0.2;
      const y = groundLevel(a, b),
        h = 0.12 + rng.next() * 0.12;
      for (const s of [-1, 1]) put(bud, 0x579c37, a + s * 0.05, y + 0.06, b, 0.09, h, 0.08, -s * 0.7);
      put(rock, tint, a, y + h, b, 0.128, 0.08, 0.125);
      put(bud, 0xffab1e, a, y + h + 0.035, b + 0.02, 0.061, 0.047, 0.06);
    }
  }

  // Keep the playable edge legible with a low split-rail fence and irregular small copses.
  const decor = town.layers.find((l) => l.name === 'decor')!.data!;
  for (const [i, id] of decor.entries()) {
    if (i % 128 === 0) yield;
    const x = i % width,
      z = Math.floor(i / width);
    if (id === 31) apple(x, z, 0.47);
    if (id === 32 || id === 33) {
      const side = x === 1 || x === width - 2;
      const end = z === height - 2 && x > 1 && x < width - 2;
      if (side || end) {
        const yaw = side ? Math.PI / 2 : 0;
        put(timber, 0x91603d, x, 0.29, z, 0.118, 0.62, 0.118);
        put(timber, 0xe9bd7c, x, 0.62, z, 0.145, 0.055, 0.145);
        for (const h of [0.2, 0.45]) put(timber, 0xba8351, x, h, z, 1.01, 0.092, 0.072, 0, yaw);
        if (rng.chance(0.46)) {
          // Keep flowers beside the fence when the stone lanes reach the town edge.
          const inward = x === 1 ? 1 : -1;
          const offset = townRoad(x + inward, z) ? 0.05 : 0.28;
          wildflowers(x + (side ? inward * offset : 0), z - (end ? 0.3 : 0));
        }
      } else if (x === 0 || x === width - 1 || z === height - 1) {
        if (i % 3 === 0 && (z < height - 1 || Math.abs(x - (width - 1) / 2) > 2.5)) {
          if (i % 5 === 0) apple(x, z, 0.68);
          else tree(x, z, 1.48 + rng.next() * 0.73, rng.chance(0.3));
        } else
          put(
            crown,
            rng.pick([0x539435, 0x73ac3c, 0x44883f]),
            x,
            0.28,
            z,
            townRoad(x - 1, z) || townRoad(x + 1, z) ? 0.88 : 1.22,
            0.65 + rng.next() * 0.38,
            1.14,
          );
      } else if (id === 32) tree(x, z, 1.27 + rng.next() * 0.4, false);
      else put(crown, 0x6ca340, x, 0.32, z, 0.91, 0.75, 0.85);
    }
    if (
      !id &&
      x !== 2 &&
      x !== width - 3 &&
      backgroundGrass(i) &&
      (townRoad(x - 1, z) || townRoad(x + 1, z) || townRoad(x, z - 1) || townRoad(x, z + 1)) &&
      rng.chance(0.33)
    )
      wildflowers(x, z);
  }

  for (let z = 3; z < height + 14; z += 1.55) {
    yield;
    for (let x = -15; x < width + 15; x += 1.55) {
      const a = x + rng.next() * 0.96,
        b = z + rng.next() * 0.96;
      if (
        (a > -1.6 && a < width + 0.6 && b < height + 0.7) ||
        Math.abs(a - (width - 1) / 2) < 2.25 ||
        shoreDistance(a, b) < 0.85
      )
        continue;
      if (a > width && a < width + 6 && b < height) {
        if (rng.chance(0.67)) apple(a, b, 0.54 + rng.next() * 0.15);
      } else if (rng.chance(0.76)) tree(a, b, 1.7 + rng.next() * 1.83, rng.chance(0.52));
      else wildflowers(a, b);
    }
  }
  for (let z = 2.5; z < height + 11; z += 0.37) {
    for (const sign of [-1, 1]) {
      const x = brook(z) + sign * (1.42 + 0.24 * Math.sin(z * 0.65) + rng.next() * 0.4);
      const r = 0.18 + rng.next() ** 2 * 0.75;
      const bankRock = new Scenery();
      bankRock.put(
        rock,
        rng.pick([0x77837a, 0x9ca18b, 0xb3b09a, 0x6d7873]),
        x,
        groundLevel(x, z),
        z,
        r,
        r * 0.73,
        r * 0.89,
        0,
        z,
      );
      plants.stamp(bankRock);
      if (rng.chance(0.23)) wildflowers(x + sign * 0.43, z);
      if (rng.chance(0.24))
        for (let k = -2; k <= 2; k++)
          put(
            bud,
            0x7ead33,
            x + sign * 0.17,
            0.19,
            z + k * 0.065,
            0.075,
            0.41 + rng.next() * 0.38,
            0.12,
            0.17 * k,
          );
    }
  }
  yield* plants.emitSteps(output);
}

const tiles = town.layers.find((l) => l.name === 'background')!.data!;
function backgroundGrass(i: number) {
  return tiles[i] === 1 || tiles[i] === 13 || tiles[i] === 14;
}

export function harbour(world: Scenery, id: number, x: number, z: number) {
  const put = world.put.bind(world);
  if (id === 94) {
    for (let n = -2; n <= 2; n++)
      put(timber, n % 2 ? 0xbd8350 : 0xd79b60, x, -0.052, z + n * 0.2, 1.06, 0.138, 0.19);
    for (const dx of [-0.48, 0.48]) put(post, 0x885536, x + dx, -0.04, z - 0.39, 0.128, 0.46, 0.128);
  } else if (id === 22) {
    if (x % 2 === 0) put(post, 0x925e3f, x - 0.5, 0.33, z, 0.134, 0.66, 0.134);
    for (const h of [0.25, 0.51]) put(timber, 0xc48a52, x, h, z, 1.01, 0.083, 0.083);
  } else if (id === 93) {
    z -= 0.55;
    put(hull, 0xad482f, x, -0.022, z, 0.82, 0.32, 1.6);
    put(hull, 0xffde9d, x, 0.161, z, 0.85, 0.07, 1.64);
    put(hull, 0x694430, x, 0.2, z, 0.69, 0.045, 1.4);
    for (const dz of [-0.32, 0.26]) put(timber, 0xd79b62, x, 0.24, z + dz, 0.67, 0.048, 0.15);
    put(post, 0x885536, x, 0.67, z - 0.28, 0.055, 1.08, 0.055);
    put(timber, 0xdf4930, x + 0.2, 1.04, z - 0.28, 0.4, 0.22, 0.04);
  }
}
