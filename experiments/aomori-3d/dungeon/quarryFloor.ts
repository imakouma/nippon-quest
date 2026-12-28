import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import { quarryStyle } from './quarryStyle';
import type { DungeonPlan } from './plan';

export function quarryFloor(plan: DungeonPlan) {
  const { id, width, height, wall, decor, chests } = plan;
  const oya = id === 'tochigi' || id === 'hyogo' || id === 'shimane';
  const style = quarryStyle(id);
  const rng = createRng(id + ':quarry-dust');
  const canvas = document.createElement('canvas');
  const scale = 36;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  c.fillStyle = style.soil;
  c.fillRect(0, 0, width, height);

  function pool(x: number, z: number, radius: number, tint: string) {
    const wash = c.createRadialGradient(x, z, 0, x, z, radius);
    wash.addColorStop(0, tint);
    wash.addColorStop(1, tint.slice(0, 7) + '00');
    c.fillStyle = wash;
    c.fillRect(x - radius, z - radius, 2 * radius, 2 * radius);
  }
  // A floor of compacted grit, with long scrape marks left by dragged stone.
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width; x++) {
      if (wall(x, z)) continue;
      const cell = z * width + x;
      const rail = plan.background[cell] === 226;
      c.save();
      c.translate(x + 0.5, z + 0.5);
      pool(
        0,
        0,
        0.91,
        rng.pick(oya ? ['#e0cb9f88', '#42505867', '#b3beb57e'] : ['#e5be888b', '#bea38777', '#89644266']),
      );
      c.fillStyle = '#29192127';
      c.fillRect(-0.5, -0.5, 1, 0.022);
      c.fillRect(-0.5, -0.5, 0.022, 1);
      c.fillStyle = '#ffeabb32';
      c.fillRect(-0.48, -0.476, 0.95, 0.021);
      if (rail) {
        c.fillStyle = '#34293952';
        c.fillRect(-0.5, -0.33, 1, 0.66);
      }
      for (let j = 0; j < 29; j++) {
        const sx = rng.next() - 0.5,
          sz = rng.next() - 0.5;
        const w = j < 3 ? 0.12 + rng.next() * 0.24 : 0.02 + rng.next() ** 3 * 0.082;
        c.fillStyle = rng.chance(0.5) ? '#42293054' : '#ffedd155';
        c.fillRect(sx, sz, Math.min(0.5 - sx, w), 0.023 + rng.next() * 0.03);
      }
      for (const [dx, dz] of [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ] as const) {
        if (wall(x + dx, z + dz)) {
          const shade = c.createLinearGradient(0, -0.51, 0, 0.29);
          shade.addColorStop(0, '#181523d9');
          shade.addColorStop(0.39, oya ? '#21223a58' : '#2837226b');
          shade.addColorStop(1, '#18152300');
          c.fillStyle = shade;
          c.fillRect(-0.51, -0.51, 1.02, 0.8);
          for (let k = 0; k < 5; k++) {
            const u = rng.next() * 0.9 - 0.45,
              v = -0.485 + rng.next() * 0.23;
            const w = 0.03 + 0.096 * rng.next();
            c.fillStyle = '#1d1c2a6f';
            c.fillRect(u, v, w, 0.064);
            c.fillStyle = oya ? '#c1baa4a6' : '#e3c497a6';
            c.fillRect(u, v - 0.025, w, 0.04);
          }
        }
        c.rotate(Math.PI / 2);
      }
      if (decor[cell]) pool(0, 0.02, 0.69, '#141321ce');
      c.restore();
    }
  }
  for (const { x, z } of chests) pool(x + 0.5, z + 0.52, 0.7, '#251d2dbb');
  decor.forEach((gid, i) => {
    const x = (i % width) + 0.5,
      z = Math.floor(i / width) + 0.5;
    if (gid === 54) pool(x, z + 0.88, 2.17, '#ffae4ee0');
    if (gid === 256) pool(x, z, 1.56, style.glow);
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, height).rotateX(-Math.PI / 2),
    new T.MeshLambertMaterial({ map }),
  );
  mesh.position.set((width - 1) / 2, 0, (height - 1) / 2);
  mesh.receiveShadow = true;
  return mesh;
}
