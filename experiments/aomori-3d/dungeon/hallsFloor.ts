import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import type { DungeonPlan } from './plan';

// The join positions and mat bindings follow fieldArt 50–51 and dungeonTiles 237–242.
export function hallFloor(plan: DungeonPlan) {
  const { width, height, wall, decor, background } = plan;
  const temple = background.includes(50);
  const residence = background.includes(241);
  const inuyama = plan.id === 'aichi' && !plan.secret;
  const grain = createRng(plan.id + ':floor');
  const canvas = document.createElement('canvas');
  const size = 40;
  canvas.width = width * size;
  canvas.height = height * size;
  const c = canvas.getContext('2d')!;
  c.scale(size, size);
  const seams = temple || residence ? [5, 11, 3, 13] : [8, 3, 12];
  const stains = temple
    ? ['#ad6040', '#ad6540', '#b06943', '#b16b48', '#ba7246']
    : residence
      ? ['#895337', '#a2603d', '#985238', '#9f6240', '#a36a42']
      : inuyama
        ? ['#a66841', '#b3784c', '#a87045', '#ad734d', '#af7652']
        : ['#cc8c58', '#cf9767', '#d39c6a', '#d49c64', '#d19a60'];
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  function tatami() {
    const straw = residence
      ? grain.pick(['#bcb875', '#b1b473', '#babc77', '#c2bc80'])
      : temple
        ? '#dfb972'
        : inuyama
          ? '#bbbf86'
          : '#adb96c';
    rect(straw, 0, 0, 1, 1);
    for (let j = 0; j < size; j += 2) rect('#fff7ba42', 0, j / size, 1, 1 / size);
    for (let i = 1; i < 6; i++) rect('#62391922', i / 6, 0, 0.018, 1);
    if (residence) {
      // The narrow indigo binding runs around all four sides of a house mat.
      for (const x of [0, 0.975]) rect('#26374a', x, 0, 0.025, 1);
    }
    for (const z of [0, 0.925]) {
      rect(temple ? '#254f43' : residence || inuyama ? '#35475b' : '#ad6927', 0, z, 1, 0.075);
      for (let k = 0; k < 10; k++) rect('#ffe79cc0', k / 10 + 0.03, z + 0.025, 0.04, 0.025);
    }
  }
  function planks() {
    const h = 1 / seams.length;
    seams.forEach((joint, row) => {
      const y = row * h;
      rect(grain.pick(stains), 0, y, 1, h);
      rect('#54222091', 0, y, 1, 0.018);
      rect('#ffd6976b', 0, y + 0.021, 1, 0.019);
      rect('#4d261974', joint / 16, y, 0.018, h);
      for (let i = 0; i < 5; i++) {
        const w = 0.045 + grain.next() * 0.45;
        rect(i % 2 ? '#6730202b' : '#ffdc8b36', grain.next() * (1 - w), y + h * grain.next(), w, 0.02);
      }
    });
  }
  background.forEach((gid, i) => {
    const x = i % width,
      z = Math.floor(i / width);
    if (wall(x, z)) return;
    c.save();
    c.translate(x, z);
    if (gid === 51 || gid === 238 || gid === 241) tatami();
    else planks();
    // Soft contact shadows against all four walls, independent of sun direction.
    for (const [dx, dz] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ] as const) {
      if (wall(x + dx, z + dz)) {
        const shade = c.createLinearGradient(0, 0, 0, 0.58);
        shade.addColorStop(0, '#1b0d20be');
        shade.addColorStop(0.36, '#31172754');
        shade.addColorStop(1, '#31172700');
        c.fillStyle = shade;
        c.fillRect(0, 0, 1, 0.58);
      }
      c.translate(1, 0);
      c.rotate(Math.PI / 2);
    }
    c.restore();
  });
  function wash(x: number, z: number, radius: number, tint: string) {
    const g = c.createRadialGradient(x, z, 0, x, z, radius);
    g.addColorStop(0, tint);
    g.addColorStop(1, tint.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(x - radius, z - radius, radius * 2, radius * 2);
  }
  decor.forEach((gid, i) => {
    if (!gid) return;
    const x = (i % width) + 0.5,
      z = Math.floor(i / width) + 0.5;
    if (gid === 54) wash(x, z + 0.7, 1.88, '#ffad37cc');
    if (gid === 265) wash(x, z, 2.1, '#ffb44fe0');
    if ([28, 59, 262, 263].includes(gid)) wash(x, z, 1.72, '#ffd064c4');
    if (gid !== 54) wash(x, z, 0.72, '#1d0d1cea');
  });
  for (const p of plan.chests) wash(p.x + 0.5, p.z + 0.5, 0.81, '#251023dc');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const floor = new T.Mesh(
    new T.PlaneGeometry(width, height).rotateX(-Math.PI / 2),
    new T.MeshLambertMaterial({ map }),
  );
  floor.position.set((width - 1) / 2, 0, (height - 1) / 2);
  floor.receiveShadow = true;
  return floor;
}
