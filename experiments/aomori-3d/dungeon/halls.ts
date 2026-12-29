import * as T from 'three';
import { RoomArt } from '../interior/art';
import { Scenery } from '../scenery';
import { hallFloor } from './hallsFloor';
import type { DungeonPlan } from './plan';
import { andon, partition, residenceBay } from './residence';

const ink = 0x281e2b,
  wood = 0x623328,
  gold = 0xf4b338,
  brass = 0xac6326;

// Keep the bulk of the maze dark. Only the exposed edge of a wall has a finished facade.
function walls(plan: DungeonPlan, stage: Scenery) {
  const { id, wall, width, background } = plan;
  const temple = background.includes(50);
  const residence = background.includes(241);
  const frame = id === 'hokkaido' ? 0x35514a : id === 'tokyo' ? 0x253953 : id === 'kyoto' ? 0x703d43 : wood;
  const darkCladding = ['aichi', 'kumamoto', 'osaka', 'miyagi', 'nagano'].includes(id);
  const shuri = id === 'okinawa';
  const redTile = shuri || id === 'fukushima';
  const plaster = shuri ? 0xd94d30 : id === 'hyogo' ? 0xfffcf0 : 0xf1e7cf;
  const lacquer = id === 'yamagata' ? 0x51342c : id === 'nara' ? 0xb13b25 : 0x7d2d1f;
  const { box } = new RoomArt(stage);
  background.forEach((gid, i) => {
    const x = i % width,
      z = Math.floor(i / width);
    if (!wall(x, z)) return;
    box(temple ? 0x39232c : residence ? 0x482d2b : 0x3b3240, x, 0.51, z, 1, 1.21, 1);
    for (const [dx, dz] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ] as const) {
      if (wall(x + dx, z + dz)) continue;
      const yaw = Math.atan2(dx, dz);
      const trim = (color: number, u: number, y: number, deep: number, w: number, h: number, d: number) =>
        box(color, x + dx * deep + dz * u, y, z + dz * deep - dx * u, w, h, d, yaw);
      const front = dz === 1;
      if (residence) {
        residenceBay(trim, front && gid === 244, frame);
        continue;
      }
      const paper = temple && front && gid === 53;
      trim(ink, 0, 0.09, 0.51, 1, 0.17, 0.055);
      trim(temple ? 0x843f26 : 0x512c2b, 0, 0.21, 0.511, 1, 0.086, 0.08);
      trim(paper ? 0xffdda0 : temple ? 0x99502c : plaster, 0, 0.655, 0.501, 1, 0.82, 0.022);
      if (temple) {
        for (const s of [-1, 1]) {
          trim(paper ? 0x9a4f23 : wood, s * 0.167, 0.65, 0.523, 0.035, 0.812, 0.024);
          if (paper) trim(0xb86e2f, 0, 0.65 + s * 0.136, 0.523, 1, 0.031, 0.024);
        }
        // Gold-leaf lintel, lacquered sill and small jade inlays between bays.
        trim(gold, 0, 0.261, 0.521, 1, 0.032, 0.062);
        trim(brass, 0, 1.043, 0.534, 1, 0.111, 0.08);
        trim(gold, 0, 1.087, 0.549, 1, 0.048, 0.098);
        trim(0x22484d, 0, 1.147, 0.411, 0.49, 0.038, 0.1);
        trim(gold, 0, 1.166, 0.411, 0.094, 0.022, 0.071);
      } else {
        if (front && gid === 240) {
          trim(0x988375, 0, 0.683, 0.52, 0.177, 0.332, 0.027);
          trim(0x292334, 0, 0.675, 0.538, 0.114, 0.272, 0.018);
        } else {
          trim(wood, 0, 0.64, 0.516, 1, 0.071, 0.059);
          trim(wood, 0, 0.65, 0.522, 0.063, 0.81, 0.059);
        }
        if (darkCladding) {
          for (let row = 0; row < 3; row++) {
            trim(row === 1 ? 0x442e2c : 0x392a2c, 0, 0.27 + 0.09 * row, 0.546, 0.94, 0.082, 0.063);
          }
          trim(0x916b43, 0, 0.495, 0.554, 0.941, 0.032, 0.068);
          trim(0x263241, 0, 1.127, 0.346, 1, 0.072, 0.46);
          for (let k = -2; k <= 2; k++) {
            trim(0x526475, k * 0.2, 1.169, 0.35, 0.077, 0.067, 0.483);
            trim(0x8493a0, k * 0.2, 1.157, 0.588, 0.089, 0.088, 0.036);
          }
        } else {
          trim(redTile ? 0x702c2c : 0x293042, 0, 1.127, 0.346, 1, 0.072, 0.461);
          for (const u of [-0.375, -0.125, 0.125, 0.375])
            trim(redTile ? (shuri ? 0xe47943 : 0xa64d3d) : 0x55647b, u, 1.17, 0.35, 0.079, 0.069, 0.478);
          if (shuri) {
            trim(0x167475, 0, 0.929, 0.537, 1, 0.063, 0.047);
            trim(gold, 0, 0.878, 0.54, 1, 0.045, 0.054);
          }
        }
      }
      trim(ink, 0, 0.997, 0.518, 1, 0.078, 0.068);
      for (const s of [-1, 1]) {
        trim(temple ? lacquer : shuri ? 0x941e19 : 0x4d2a28, s * 0.469, 0.627, 0.529, 0.062, 0.97, 0.079);
        if (temple || shuri) trim(gold, s * 0.469, 0.91, 0.539, 0.062, 0.092, 0.09);
      }
    }
  });
}

function lantern({ box, cylinder }: RoomArt, light: RoomArt) {
  cylinder(ink, 0, 0.073, 0, 0.29, 0.135, 0.218);
  cylinder(0x46505b, 0, 0.44, 0, 0.098, 0.67, 0.07);
  for (const h of [0.17, 0.69]) cylinder(brass, 0, h, 0, 0.123, 0.05);
  box(ink, 0, 0.767, 0, 0.48, 0.099, 0.48);
  light.box(0xffda79, 0, 0.971, 0, 0.347, 0.319, 0.347);
  for (const dx of [-0.175, 0.175])
    for (const dz of [-0.175, 0.175]) box(ink, dx, 0.965, dz, 0.039, 0.336, 0.039);
  box(gold, 0, 1.14, 0, 0.49, 0.045, 0.49);
  cylinder(0x293943, 0, 1.23, 0, 0.385, 0.171, 0.091, 0, 0, 8);
  cylinder(gold, 0, 1.36, 0, 0.07, 0.11, 0.017);
}

function crate({ box }: RoomArt) {
  box(0xc18854, 0, 0.333, 0, 0.73, 0.636, 0.73);
  for (const y of [0.08, 0.328, 0.607]) box(0x7b422d, 0, y, 0, 0.752, 0.056, 0.752);
  for (const s of [-1, 1]) box(0x9c5730, 0, 0.651, s * 0.21, 0.716, 0.017, 0.021);
  for (const dir of [0, Math.PI / 2]) box(0x95502c, 0, 0.338, 0, 0.066, 0.675, 0.77, dir);
}

function altar({ box, cylinder, oval }: RoomArt, light: RoomArt) {
  box(ink, 0, 0.08, 0, 0.96, 0.15, 0.83);
  box(0x9f98a8, 0, 0.263, 0, 0.84, 0.23, 0.65);
  box(0xffeacc, 0, 0.402, 0, 0.94, 0.104, 0.765);
  box(gold, 0, 0.261, 0.334, 0.65, 0.049, 0.03);
  // Miniature gilded canopy on the back of the altar, within its original footprint.
  for (const side of [-1, 1]) {
    const x = side * 0.371;
    cylinder(0x893520, x, 0.896, -0.298, 0.053, 0.908);
    for (const y of [0.537, 1.232]) cylinder(gold, x, y, -0.298, 0.073, 0.102);
    box(brass, x, 1.389, -0.26, 0.253, 0.064, 0.403, 0, side * 0.18);
  }
  box(0x174443, 0, 1.321, -0.263, 0.89, 0.095, 0.298);
  box(gold, 0, 1.384, -0.263, 0.814, 0.055, 0.385);
  box(0x8c3c21, 0, 1.436, -0.274, 0.636, 0.064, 0.274);
  box(gold, 0, 1.479, -0.278, 0.547, 0.045, 0.169);
  cylinder(0x932b26, 0, 0.53, 0, 0.322, 0.15, 0.23);
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5;
    oval(
      j % 2 ? gold : 0xffdc67,
      Math.sin(a) * 0.19,
      0.655,
      Math.cos(a) * 0.19,
      0.13,
      0.184,
      0.312,
      a,
      0,
      -0.37,
    );
  }
  cylinder(brass, 0, 0.948, -0.19, 0.324, 0.045, 0.324, Math.PI / 2, 0, 16);
  cylinder(0xffcd4f, 0, 0.948, -0.156, 0.28, 0.033, 0.28, Math.PI / 2, 0, 16);
  light.oval(0xffed97, 0, 0.915, 0, 0.339, 0.382, 0.339);
  cylinder(gold, 0, 1.124, 0, 0.124, 0.217, 0.008);
}

// Folding gold screens. Each panel carries part of a pine-and-sun landscape.
function screen({ box, oval, cylinder }: RoomArt) {
  box(ink, 0, 0.046, 0, 0.911, 0.091, 0.25);
  for (const s of [-1, 1]) {
    const a = -s * 0.345;
    box(ink, s * 0.221, 0.473, 0, 0.479, 0.84, 0.055, a);
    box(s > 0 ? 0xffce5b : 0xe5a436, s * 0.221, 0.475, 0, 0.44, 0.761, 0.069, a);
    box(gold, s * 0.433, 0.839, 0.084, 0.034, 0.093, 0.069, a);
  }
  cylinder(0xd34629, 0.229, 0.632, 0.079, 0.105, 0.022, 0.105, Math.PI / 2, 0, 14);
  box(0x674131, -0.23, 0.329, 0.066, 0.053, 0.495, 0.037, 0, 0.29);
  for (const [x, y, w] of [
    [-0.266, 0.595, 0.239],
    [-0.179, 0.418, 0.301],
    [-0.308, 0.305, 0.193],
  ] as const) {
    oval(0x19443c, x, y, 0.102, w, 0.114, 0.042);
    oval(0x558050, x - 0.018, y + 0.034, 0.117, w * 0.69, 0.075, 0.029);
  }
  for (let i = 0; i < 3; i++) box(0xffedab, 0.18 + i * 0.06, 0.379 - 0.036 * i, 0.1, 0.196, 0.022, 0.021);
}

function brazier({ cylinder, oval }: RoomArt, light: RoomArt) {
  cylinder(ink, 0, 0.067, 0, 0.345, 0.13, 0.32);
  cylinder(0x88452a, 0, 0.224, 0, 0.284, 0.276, 0.411);
  cylinder(brass, 0, 0.368, 0, 0.413, 0.05);
  cylinder(ink, 0, 0.396, 0, 0.355, 0.018);
  for (let j = 0; j < 7; j++) {
    const x = 0.188 * Math.sin(j * 2.4),
      z = 0.175 * Math.cos(j * 2.4);
    light.oval(j % 2 ? 0xff6330 : 0xffbb39, x, 0.431, z, 0.16, 0.08, 0.175);
    oval(0x432b32, x, 0.472, z, 0.14, 0.063, 0.113);
  }
}

export function hallStructure(plan: DungeonPlan) {
  const stage = new Scenery(),
    lit = new Scenery();
  const torches: { x: number; z: number }[] = [];
  const stone = new T.MeshLambertMaterial();
  walls(plan, stage);
  plan.decor.forEach((gid, i) => {
    if (!gid) return;
    const x = i % plan.width,
      z = Math.floor(i / plan.width);
    const art = new RoomArt(stage, x, z),
      light = new RoomArt(lit, x, z);
    if (gid === 54) {
      art.box(ink, 0, 0.524, 0.551, 0.18, 0.245, 0.069);
      art.cylinder(wood, 0, 0.727, 0.647, 0.051, 0.526, 0.055, 0.34);
      art.cylinder(brass, 0, 0.956, 0.728, 0.078, 0.155, 0.156);
      light.oval(0xff6e1c, 0, 1.108, 0.73, 0.24, 0.31, 0.21);
      torches.push({ x, z });
    } else if (gid === 28) lantern(art, light);
    else if (gid === 37) crate(art);
    else if (gid === 59) altar(art, light);
    else if (gid === 261) screen(art);
    else if (gid === 262) brazier(art, light);
    else if (gid === 264) partition(art);
    else if (gid === 265) andon(art, light);
    else if (gid === 263) {
      art.box(wood, 0, 0.09, 0, 0.991, 0.173, 0.965);
      art.box(0xa8bd74, 0, 0.197, 0, 0.962, 0.051, 0.921);
      art.box(gold, 0, 0.236, 0.144, 0.646, 0.069, 0.466);
      art.box(0xce252d, 0, 0.293, 0.144, 0.623, 0.08, 0.451);
      screen(new RoomArt(stage, x, z - 0.304, 0.227));
    }
  });
  const glow = new T.MeshBasicMaterial();
  return { stone, solid: stage.finish(stone), lit: lit.finish(glow), glow, torches };
}

export function buildHalls(scene: T.Scene, plan: DungeonPlan) {
  const floor = hallFloor(plan);
  const { solid, stone, lit, glow, torches } = hallStructure(plan);
  const flame = new T.InstancedMesh(
    new T.OctahedronGeometry(0.5),
    new T.MeshBasicMaterial({ color: 0xffeb89 }),
    torches.length,
  );
  const pen = new T.Object3D();
  flame.frustumCulled = false;
  scene.add(floor, solid, lit, flame);
  return {
    floor: floor.material,
    stone,
    animate(t: number, angle: number) {
      glow.color.setScalar(0.917 + Math.sin(t * 4.1) * 0.068);
      torches.forEach(({ x, z }, i) => {
        const sway = Math.sin(t * 5 + i * 7);
        pen.position.set(
          x + 0.025 * sway + 0.067 * Math.sin(angle),
          1.161,
          z + 0.73 + 0.067 * Math.cos(angle),
        );
        pen.rotation.z = -0.123 * sway;
        pen.scale.set(0.149, 0.374 + 0.069 * Math.sin(t * 9 + i), 0.163);
        pen.updateMatrix();
        flame.setMatrixAt(i, pen.matrix);
      });
      flame.instanceMatrix.needsUpdate = true;
    },
  };
}
