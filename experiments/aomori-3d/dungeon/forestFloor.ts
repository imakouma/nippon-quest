import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import type { DungeonPlan } from './plan';

// Paint over tile borders so the moss, light and fallen leaves continue across the trail.
export function forestFloor(plan: DungeonPlan) {
  const { id, width, height, background, wall } = plan;
  const sagano = id === 'kyoto';
  const rng = createRng(id + ':trail');
  const canvas = document.createElement('canvas');
  const resolution = 40;
  canvas.width = width * resolution;
  canvas.height = height * resolution;
  const c = canvas.getContext('2d')!;
  c.scale(resolution, resolution);
  c.fillStyle = sagano ? '#b7be6c' : '#d2b274';
  c.fillRect(0, 0, width, height);
  function dapple(x: number, z: number, r: number, color: string) {
    const shade = c.createRadialGradient(x, z, 0, x, z, r);
    shade.addColorStop(0, color);
    shade.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = shade;
    c.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  background.forEach((tile, i) => {
    const x = (i % width) + 0.5,
      z = Math.floor(i / width) + 0.5;
    if (tile === 246) dapple(x, z, 0.94, sagano ? '#74a743e8' : '#85a942dd');
    if (tile !== 245 && tile !== 246) return;
    for (let j = 0; j < 4; j++) {
      const r = 0.17 + rng.next() * 0.65;
      dapple(x + rng.next() - 0.5, z + rng.next() - 0.5, r, j % 2 ? '#65782c69' : '#ffffb16a');
    }
  });
  background.forEach((_, i) => {
    const x = i % width,
      z = Math.floor(i / width);
    if (wall(x, z)) return;
    c.save();
    c.translate(x + 0.5, z + 0.5);
    for (let n = 0; n < 4; n++) {
      const a = (n * Math.PI) / 2;
      if (wall(x + Math.round(Math.sin(a)), z - Math.round(Math.cos(a)))) {
        // Feather the ends of each shadow around concave corners of the trail.
        dapple(-0.25, -0.54, 0.79, '#12301abd');
        dapple(0.25, -0.54, 0.79, '#12301abd');
      }
      c.rotate(Math.PI / 2);
    }
    for (let j = 0; j < 16; j++) {
      const fallenLeaf = j < 3;
      const r = fallenLeaf ? 0.082 + rng.next() * 0.04 : 0.018 + rng.next() * 0.029;
      c.beginPath();
      c.ellipse(
        rng.next() - 0.5,
        rng.next() - 0.5,
        r,
        r * (fallenLeaf ? 0.18 : 0.64),
        rng.next() * Math.PI,
        0,
        2 * Math.PI,
      );
      c.fillStyle = fallenLeaf
        ? rng.pick(['#98702a88', '#f6e687c4', '#517c3396'])
        : rng.pick(['#4f4a253a', '#fbe49592']);
      c.fill();
    }
    if (plan.decor[i]) dapple(0, 0.06, 0.65, '#202b1cc7');
    if (plan.decor[i] === 59) dapple(0, 0, 1.4, '#ffec9ec0');
    c.restore();
  });
  for (const p of plan.chests) dapple(p.x + 0.5, p.z + 0.55, 0.7, '#322917c6');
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
