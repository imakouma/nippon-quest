import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import type { DungeonPlan } from './plan';

export function limestoneFloor(plan: DungeonPlan) {
  const { width, height, background, wall, decor, id } = plan;
  const palette =
    id === 'gunma'
      ? { floor: ['#cb9c7d', '#c79473', '#d7a67a'], water: '#5aa5bb', rim: '#b1f0e5', glow: '#ffc4766b' }
      : id === 'saitama'
        ? { floor: ['#92ad9f', '#99b6a4', '#a1b7a6'], water: '#289995', rim: '#8df0db', glow: '#61ffd670' }
        : { floor: ['#9288b6', '#9183b6', '#998dbd'], water: '#576ccd', rim: '#85ddff', glow: '#c661ff85' };
  const rng = createRng(id + ':travertine');
  const canvas = document.createElement('canvas');
  const scale = 40;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  c.fillStyle = '#312d43';
  c.fillRect(0, 0, width, height);
  function halo(x: number, z: number, r: number, color: string) {
    const g = c.createRadialGradient(x, z, 0, x, z, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = g;
    c.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  const edges = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const;
  background.forEach((gid, i) => {
    const x = i % width,
      z = Math.floor(i / width);
    if (wall(x, z)) return;
    c.save();
    c.translate(x + 0.5, z + 0.5);
    c.fillStyle = rng.pick(palette.floor);
    c.fillRect(-0.5, -0.5, 1, 1);
    c.fillStyle = '#2c22391f';
    c.fillRect(-0.5, -0.5, 1, 0.02);
    c.fillRect(-0.5, -0.5, 0.02, 1);
    // Strips of carbonate grow along previous waterlines.
    for (let j = 0; j < 3; j++) {
      const y = rng.next() * 0.7 - 0.35;
      const span = 0.12 + rng.next() * 0.32;
      const dy = 0.25 * rng.next() - 0.125;
      for (let k = 0; k < 2; k++) {
        c.beginPath();
        c.moveTo(-span, y + 0.045 * k);
        c.bezierCurveTo(-0.07, y - dy, 0.085, y + dy + 0.06 * k, span, y + dy + 0.04 * k);
        c.strokeStyle = k ? '#ffffde38' : '#43395d24';
        c.lineWidth = 0.025;
        c.stroke();
      }
    }
    for (let j = 0; j < 18; j++) {
      c.fillStyle = j % 2 ? '#4e314029' : '#fff4ce48';
      c.fillRect(rng.next() * 0.91 - 0.47, rng.next() * 0.94 - 0.46, 0.027 + 0.057 * rng.next(), 0.029);
    }
    if (gid === 222) {
      const water = c.createLinearGradient(0, -0.27, 0, 0.29);
      water.addColorStop(0, palette.water);
      water.addColorStop(1, palette.rim);
      c.beginPath();
      c.ellipse(
        0,
        0,
        0.34 + rng.next() * 0.1,
        0.23 + rng.next() * 0.08,
        rng.next() * 0.24 - 0.12,
        0,
        Math.PI * 2,
      );
      c.fillStyle = water;
      c.fill();
      c.lineWidth = 0.038;
      c.strokeStyle = '#f5f5ce91';
      c.stroke();
      c.fillStyle = '#edffffae';
      c.fillRect(-0.18, -0.095, 0.19, 0.04);
      c.fillRect(0.07, 0.036, 0.09, 0.026);
    }
    for (const [dx, dz] of edges) {
      if (wall(x + dx, z + dz)) {
        const depth = c.createLinearGradient(0, -0.5, 0, 0.36);
        depth.addColorStop(0, '#191533d1');
        depth.addColorStop(0.34, '#201c4256');
        depth.addColorStop(1, '#201c4200');
        c.fillStyle = depth;
        c.fillRect(-0.5, -0.5, 1, 0.86);
      }
      c.rotate(Math.PI / 2);
    }
    c.restore();
  });
  background.forEach((gid, i) => {
    const x = (i % width) + 0.5,
      z = Math.floor(i / width) + 0.5;
    const item = decor[i];
    if (gid === 224 && i % 3 === 0) halo(x, z + 0.78, 1.99, palette.glow);
    if (item === 54) halo(x, z + 0.8, 1.75, '#ffa943d1');
    else if (item === 59) halo(x, z, 1.82, '#ffdb74cc');
    else if (item === 253) halo(x, z, 1.65, palette.glow);
    if (item && item !== 54) halo(x, z + 0.08, 0.79, '#21172fcc');
  });
  for (const p of plan.chests) halo(p.x + 0.5, p.z + 0.57, 0.77, '#1d162eda');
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
