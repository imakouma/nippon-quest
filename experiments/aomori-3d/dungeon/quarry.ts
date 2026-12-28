import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import { RoomArt } from '../interior/art';
import { Scenery } from '../scenery';
import { cavernProps } from './cavernProps';
import { quarryStyle } from './quarryStyle';
import type { DungeonPlan } from './plan';
import { quarryFloor } from './quarryFloor';

const iron = 0x34343d,
  wood = 0x764229,
  oak = 0xca884a;
const sides = [-1, 1];

// Tile 226 has two east–west rails and three sleepers. Short sections stay passable.
function rail({ box }: RoomArt) {
  for (const x of [-0.36, 0, 0.36]) {
    box(0x5a3427, x, 0.012, 0, 0.137, 0.032, 0.64);
    for (const side of sides) box(iron, x, 0.032, side * 0.257, 0.044, 0.027, 0.045);
  }
  for (const side of sides) {
    box(iron, 0, 0.034, side * 0.173, 1, 0.036, 0.061);
    box(0xb6b5af, 0, 0.054, side * 0.173, 1, 0.012, 0.042);
  }
}

function frame({ box, cylinder }: RoomArt, oya: boolean) {
  for (const side of sides) {
    box(0x514444, side * 0.324, 0.095, 0, 0.251, 0.19, 0.34);
    box(wood, side * 0.324, 0.61, 0, 0.16, 0.99, 0.217);
    box(oak, side * 0.303, 0.61, 0.11, 0.034, 0.99, 0.018);
    box(iron, side * 0.324, 0.266, 0, 0.19, 0.082, 0.25);
    box(wood, side * 0.22, 0.903, 0, 0.107, 0.416, 0.13, 0, -side * 0.75);
  }
  box(wood, 0, 1.103, 0, 0.973, 0.177, 0.264);
  box(oak, 0, 1.204, 0, 0.976, 0.043, 0.249);
  // A cast pulley, hemp line and its hook suspended under the lintel.
  cylinder(iron, 0, 0.935, 0.144, 0.134, 0.086, 0.134, Math.PI / 2);
  cylinder(oya ? 0xe5b864 : 0xbd6134, 0, 0.935, 0.191, 0.089, 0.033, 0.089, Math.PI / 2);
  cylinder(iron, 0, 0.935, 0.219, 0.034, 0.047, 0.034, Math.PI / 2);
  box(0xd8ad6f, 0.11, 0.705, 0.154, 0.027, 0.457, 0.027);
  box(iron, 0.11, 0.47, 0.154, 0.082, 0.104, 0.083);
  box(iron, 0.072, 0.393, 0.154, 0.112, 0.046, 0.063, 0, -0.36);
}

const ore = new T.DodecahedronGeometry(0.5);
function orePile(stage: Scenery, x: number, z: number, cart: boolean, colors: number[]) {
  const { box, cylinder } = new RoomArt(stage, x, z);
  if (cart) {
    for (const dx of sides)
      for (const dz of sides) {
        cylinder(iron, dx * 0.255, 0.16, dz * 0.268, 0.129, 0.088, 0.129, Math.PI / 2);
        cylinder(0xaf926c, dx * 0.255, 0.16, dz * 0.321, 0.054, 0.028, 0.054, Math.PI / 2);
      }
    box(0x465463, 0, 0.337, 0, 0.758, 0.242, 0.556);
    box(0x677681, 0, 0.483, 0, 0.83, 0.18, 0.633);
    box(iron, 0, 0.564, 0, 0.76, 0.04, 0.58);
    for (const sign of sides) {
      box(0xa1a7a7, 0, 0.579, sign * 0.302, 0.867, 0.067, 0.054);
      box(0xa1a7a7, sign * 0.414, 0.579, 0, 0.057, 0.067, 0.64);
      box(0x3b4149, sign * 0.249, 0.424, 0, 0.057, 0.34, 0.656);
    }
  } else {
    box(0x43404a, 0, 0.103, 0, 0.831, 0.21, 0.748);
  }
  const scale = cart ? 0.68 : 1;
  for (let j = 0; j < 16; j++) {
    const t = j / 16,
      radius = 0.33 * (1 - t) * scale,
      w = (0.41 - t * 0.147) * scale;
    const hue = colors[j % colors.length]!;
    stage.put(
      ore,
      hue,
      x + radius * Math.sin(j * 2.4),
      (cart ? 0.54 : 0.188) + t * t * scale * 0.534,
      z + radius * Math.cos(j * 2.4),
      w,
      w * 1.08,
      w,
      j,
      j * 0.73,
    );
  }
}

function rockWalls(stage: Scenery, plan: DungeonPlan) {
  const { wall, width, height, id, background } = plan;
  const oya = id === 'tochigi';
  const rng = createRng(id + ':cut-stone');
  const { shade, tones, ore: minerals } = quarryStyle(id);
  const { box } = new RoomArt(stage);
  const landmarks = [...plan.chests, plan.boss];
  // Step down toward the path at each point of interest, from every camera angle.
  // Leave the central cut faces high and the lowest ledge below the chest latch.
  function terrace(x: number, z: number) {
    let distance = Infinity;
    for (const p of landmarks) distance = Math.min(distance, Math.max(Math.abs(p.x - x), Math.abs(p.z - z)));
    if (distance > 5) return Infinity;
    let depth = 3;
    for (let dz = -2; dz <= 2; dz++)
      for (let dx = -2; dx <= 2; dx++)
        if (!wall(x + dx, z + dz)) depth = Math.min(depth, Math.max(Math.abs(dx), Math.abs(dz)));
    return 0.27 + (depth - 1) * 0.56 + Math.max(0, distance - 2) * 0.27;
  }
  for (let z = -3; z < height + 3; z++)
    for (let x = -3; x < width + 3; x++) {
      if (!wall(x, z)) continue;
      const rim = !wall(x - 1, z) || !wall(x + 1, z) || !wall(x, z + 1) || !wall(x, z - 1);
      const cut = rim ? 1.08 + rng.next() * 0.183 : 1.34 + 0.283 * rng.int(0, 3);
      const h = Math.min(cut, terrace(x, z));
      box(shade, x, h / 2 - 0.06, z, 1, h, 1);
      if (!rim && rng.chance(0.62)) continue;
      const tint = rng.pick(tones);
      // Hand cut Oya tuff shows nearly vertical pick marks. Nogiriyama has broad, mossy steps.
      if (rim) {
        box(tint, x, h * 0.54, z, 1.013, h * 0.79, 1.013);
        box(shade, x, h * 0.31, z, 1.017, 0.064, 1.017);
      }
      box(tint, x, h - 0.017, z, 0.972, 0.148, 0.963);
      if (oya) {
        const u = rng.next() * 0.48 - 0.24;
        for (let k = 0; k < 4; k++)
          box(
            0x546a70,
            x + u + k * 0.072 - 0.11,
            h + 0.059,
            z - 0.075,
            0.024,
            0.008,
            0.25 + rng.next() * 0.38,
            0.24,
          );
      } else if (id === 'chiba') {
        const moss = rng.chance(0.45);
        box(moss ? 0x667449 : 0xcfaa79, x + 0.08, h + 0.091, z - 0.058, 0.81, 0.095, 0.731);
        if (moss)
          for (let k = 0; k < 3; k++)
            box(
              rng.pick([0x85984d, 0x50915d]),
              x - 0.2 + 0.169 * k,
              h + 0.131,
              z + 0.136,
              0.229,
              0.064,
              0.226 + rng.next() * 0.24,
            );
      } else if (rng.chance(rim ? 0.55 : 0.28)) {
        // An exposed vein breaks into small, tilted facets, matching the ore in the carts.
        const angle = rng.next() * Math.PI;
        for (let k = -2; k <= 2; k++) {
          const n = k * 0.15;
          const r = 0.11 + 0.15 * rng.next();
          stage.put(
            ore,
            rng.pick(minerals),
            x + n * Math.cos(angle),
            h + 0.068,
            z + n * Math.sin(angle),
            r,
            r * 0.76,
            r * 0.9,
            k,
            angle,
          );
        }
      }
      if (x < 0 || z < 0 || x >= width || z >= height || background[z * width + x] !== 228) continue;
      const v = Math.min(1, h / 1.12);
      for (let p = 0; p < 4; p++)
        box(p % 2 ? 0x73452e : 0x825238, x, (0.214 + 0.223 * p) * v, z + 0.522, 0.997, 0.211 * v, 0.062);
      for (const side of sides) {
        box(oak, x + side * 0.415, h / 2, z + 0.57, 0.102, h, 0.108);
        box(iron, x + side * 0.415, 0.197 * v, z + 0.57, 0.124, 0.086 * v, 0.136);
      }
      box(wood, x, 1.034 * v, z + 0.564, 1, 0.144 * v, 0.197);
      box(oak, x, 1.126 * v, z + 0.564, 1, 0.047 * v, 0.19);
      box(0xffb74c, x, 0.598 * v, z + 0.568, 0.112, 0.106 * v, 0.054);
    }
}

export function quarryStructure(plan: DungeonPlan) {
  const stage = new Scenery(),
    rails = new Scenery();
  const props = cavernProps(stage);
  const colors = quarryStyle(plan.id).ore;
  rockWalls(stage, plan);
  plan.background.forEach((gid, i) => {
    const x = i % plan.width,
      z = Math.floor(i / plan.width);
    if (gid === 226) rail(new RoomArt(rails, x, z));
    const object = plan.decor[i];
    if (object === 54) props.add(object, x, z);
    if (object === 254) frame(new RoomArt(stage, x, z), plan.id === 'tochigi');
    if (object === 255 || object === 256) orePile(stage, x, z, object === 255, colors);
  });
  const stone = new T.MeshLambertMaterial();
  return { solid: stage.finish(stone), tracks: rails.finish(stone), stone, ...props.finish() };
}

export function buildQuarry(scene: T.Scene, plan: DungeonPlan) {
  const floor = quarryFloor(plan);
  const { solid, tracks, stone, lights, animate } = quarryStructure(plan);
  scene.add(floor, solid, tracks, lights);
  return { floor: floor.material, stone, animate };
}
