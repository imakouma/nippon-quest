import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import { gorgeStyle } from './gorgeStyle';
import type { DungeonPlan } from './plan';

export const shallow = 234;

// A single ground texture keeps the riverbed and its bank shadows fixed in world space.
export function gorgeFloor(plan: DungeonPlan) {
  const { width, height, wall, background } = plan;
  const style = gorgeStyle(plan.id);
  const rng = createRng(plan.id + ':riverbed');
  const canvas = document.createElement('canvas');
  const scale = 48;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  c.fillStyle = '#354849';
  c.fillRect(0, 0, width, height);
  function stain(x: number, z: number, radius: number, color: string) {
    const gradient = c.createRadialGradient(x, z, 0, x, z, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = gradient;
    c.fillRect(x - radius, z - radius, radius * 2, radius * 2);
  }
  // Worn slate slabs with short seams, lichen and rounded river gravel.
  background.forEach((tile, i) => {
    if (tile !== 233 && tile !== shallow) return;
    const x = i % width,
      z = Math.floor(i / width);
    c.beginPath();
    c.roundRect(x, z, 1.01, 1.01, rng.next() * 0.15 + 0.04);
    c.fillStyle = rng.pick(style.slate);
    c.fill();
    c.strokeStyle = '#dde0bc75';
    c.lineWidth = 0.022;
    c.stroke();
    for (let j = 0; j < 2; j++)
      stain(
        x + rng.next(),
        z + rng.next(),
        0.18 + rng.next() * 0.38,
        style.relief === 'maple' ? (j ? '#e5ad4eaa' : '#9347268f') : j ? '#b3c661b0' : '#276d46bc',
      );
    for (let j = 0; j < 19; j++) {
      const size = 0.014 + 0.09 * rng.next() ** 3;
      c.beginPath();
      c.ellipse(x + rng.next(), z + rng.next(), size, size * 0.57, rng.next() - 0.5, 0, Math.PI * 2);
      c.fillStyle = rng.pick(['#c9d8b878', '#eeeac061', '#214f4866', '#2e594655']);
      c.fill();
    }
  });

  // Only join wet neighbours. An isolated shallow remains a small walkable pool.
  background.forEach((tile, i) => {
    if (tile !== shallow) return;
    const x = i % width,
      z = Math.floor(i / width);
    const left = background[i - 1] === shallow ? 0 : 0.12;
    const right = background[i + 1] === shallow ? 0 : 0.12;
    const top = background[i - width] === shallow || background[i - width] === 236 ? 0 : 0.14;
    const bottom = background[i + width] === shallow ? 0 : 0.14;
    c.beginPath();
    c.roundRect(
      x + left,
      z + top,
      1.01 - left - right,
      1.01 - top - bottom,
      [top && left, top && right, bottom && right, bottom && left].map((v) => (v ? 0.29 : 0)),
    );
    c.lineWidth = 0.058;
    c.strokeStyle = '#396f668c';
    c.stroke();
    c.fillStyle = style.water + 'dd';
    c.fill();
    stain(x + 0.48, z + 0.48, 0.49, style.foam + 'e5');
    c.strokeStyle = '#baf4d881';
    c.lineWidth = 0.02;
    for (let j = 0; j < 5; j++) {
      const px = x + 0.16 + rng.next() * 0.45,
        py = z + 0.22 + rng.next() * 0.56;
      c.beginPath();
      c.moveTo(px, py);
      c.quadraticCurveTo(px + 0.11, py + 0.047, px + 0.19, py - 0.009);
      c.stroke();
    }
  });
  const shade = c.createLinearGradient(0, -0.5, 0, 0.22);
  shade.addColorStop(0, '#092338bd');
  shade.addColorStop(0.43, '#153f453d');
  shade.addColorStop(1, '#16435400');
  background.forEach((_, i) => {
    const x = i % width,
      z = Math.floor(i / width);
    if (wall(x, z)) return;
    c.save();
    c.translate(x + 0.5, z + 0.5);
    for (let side = 0; side < 4; side++) {
      const angle = (side * Math.PI) / 2;
      if (wall(x + Math.round(Math.sin(angle)), z - Math.round(Math.cos(angle)))) {
        c.fillStyle = shade;
        c.fillRect(-0.5, -0.5, 1, 0.72);
      }
      c.rotate(Math.PI / 2);
    }
    if (plan.decor[i]) stain(0, 0, 0.69, '#102b31cd');
    if (plan.decor[i] === 59) stain(0, -0.15, 1.55, '#ffe77ab8');
    c.restore();
  });
  for (const p of plan.chests) stain(p.x + 0.5, p.z + 0.56, 0.7, '#182632b5');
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
