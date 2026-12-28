import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import type { DungeonPlan } from './plan';

// Paint once, in tile coordinates. Keep the hottest seams on the original glowing floor tiles.
export function craterFloor(plan: DungeonPlan) {
  const { width, height, wall, background, decor } = plan;
  const usu = plan.id === 'hokkaido';
  const sulfur = plan.id === 'kanagawa';
  const rng = createRng(sulfur ? 'owakudani:stone' : usu ? 'usu:stone' : 'osorezan:stone');
  const flags = sulfur
    ? ['#908271', '#817777', '#867969', '#998978', '#948671', '#827666']
    : usu
      ? ['#886350', '#7d564c', '#845d4b', '#856455', '#765754', '#946a51']
      : ['#645968', '#695d6a', '#716270', '#675a66', '#665a69', '#716472', '#6d6069'];
  const canvas = document.createElement('canvas');
  const scale = 48;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  c.fillStyle = '#40384c';
  c.fillRect(0, 0, width, height);
  function glow(x: number, z: number, r: number, tint: string) {
    const gradient = c.createRadialGradient(x, z, 0, x, z, r);
    gradient.addColorStop(0, tint);
    gradient.addColorStop(1, tint.slice(0, 7) + '00');
    c.fillStyle = gradient;
    c.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  // Irregular basalt flags share corners, with narrow dark joins and chipped, lighter edges.
  const grid = Array.from({ length: height + 1 }, (_, z) =>
    Array.from(
      { length: width + 1 },
      (_, x) => [x + (rng.next() - 0.5) * 0.31, z + (rng.next() - 0.5) * 0.24] as const,
    ),
  );
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (wall(x, z)) continue;
      const [a, b, d, e] = [grid[z]![x]!, grid[z]![x + 1]!, grid[z + 1]![x + 1]!, grid[z + 1]![x]!];
      const corner = 0.017 + rng.next() ** 2 * 0.093;
      c.beginPath();
      const corners = [a, b, d, e];
      corners.forEach(([u, v], index) => {
        for (const offset of [3, 1]) {
          const [p, q] = corners[(index + offset) % 4]!;
          c.lineTo(u + (p - u) * corner, v + (q - v) * corner);
        }
      });
      c.closePath();
      c.fillStyle = rng.pick(flags);
      c.fill();
      c.strokeStyle = '#3b324478';
      c.lineWidth = 0.024;
      c.stroke();
      c.fillStyle = '#b8a4af36';
      c.beginPath();
      c.moveTo(a[0] + 0.11, a[1] + 0.052);
      c.lineTo(b[0] - 0.14, b[1] + 0.055);
      c.lineTo(a[0] + 0.2, a[1] + 0.087);
      c.closePath();
      c.fill();
      if (rng.chance(0.62))
        glow(
          x + rng.next(),
          z + rng.next(),
          0.23 + 0.65 * rng.next(),
          rng.pick(['#de986c26', '#281a342d', '#acaba626']),
        );
      for (let j = 0; j < 38; j++) {
        c.fillStyle = rng.chance(0.55) ? '#2c213333' : '#e0ccc520';
        c.fillRect(
          x + rng.next(),
          z + rng.next(),
          0.015 + rng.next() ** 3 * 0.112,
          0.015 + rng.next() * 0.046,
        );
      }
    }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (wall(x, z)) continue;
      const i = z * width + x;
      c.save();
      c.translate(x + 0.5, z + 0.5);
      for (let j = 0; j < 4; j++) {
        if (wall(x + Math.round(Math.sin((j * Math.PI) / 2)), z - Math.round(Math.cos((j * Math.PI) / 2)))) {
          const edge = c.createLinearGradient(0, -0.5, 0, 0.29);
          edge.addColorStop(0, '#110e22bb');
          edge.addColorStop(0.39, '#1e152740');
          edge.addColorStop(1, '#140e2100');
          c.fillStyle = edge;
          c.fillRect(-0.52, -0.51, 1.04, 0.81);
        }
        c.rotate(Math.PI / 2);
      }
      if (sulfur && (decor[i] === 258 || decor[i] === 257)) {
        glow(0, 0, 1.48, '#f7bc28d9');
        for (let n = 0; n < 48; n++) {
          const a = rng.next() * Math.PI * 2,
            r = 0.32 + rng.next() ** 2 * 0.61;
          c.fillStyle = rng.pick(['#ffdc5ead', '#ffc33982', '#fff7cc86']);
          c.fillRect(r * Math.cos(a), r * Math.sin(a), 0.058 + rng.next() * 0.084, 0.05);
        }
      }
      if (usu && decor[i] === 258) glow(0, 0, 1.1, '#f5c853a0');
      if (decor[i]) glow(0, 0.04, 0.69, '#100a21ff');
      const hot = background[i] === 230;
      if (hot || rng.chance(0.31)) {
        c.rotate(rng.next() * Math.PI);
        const size = hot ? 0.42 + 0.26 * rng.next() : 0.2 + 0.14 * rng.next();
        c.translate(0, (rng.next() - 0.5) * 0.54);
        c.scale(size, size);
        const crack = new Path2D();
        crack.moveTo(-1.12, 0);
        crack.lineTo(-0.39, -0.36 * rng.next());
        crack.lineTo(-0.25, 0.05);
        crack.lineTo(0.12, -0.15);
        crack.lineTo(0.24, 0.025);
        crack.lineTo(0.56, 0.05);
        crack.lineTo(0.89 + 0.3 * rng.next(), 0.68 * rng.next());
        crack.moveTo(0.24, 0.025);
        crack.lineTo(0.06, 0.36);
        crack.lineTo(0.18, 0.63);
        if (hot) {
          glow(0, 0, 2.25, '#fa431984');
          glow(0.2, 0, 0.82, '#ff65316c');
          crack.moveTo(-0.25, 0.05);
          crack.lineTo(-0.37, 0.36);
          crack.lineTo(-0.56, 0.49);
        }
        c.strokeStyle = hot ? '#9b3023' : '#412839aa';
        c.lineWidth = 0.156;
        c.stroke(crack);
        c.strokeStyle = hot ? '#ff7632' : '#a4493277';
        c.lineWidth = 0.078;
        c.stroke(crack);
        if (hot) {
          c.strokeStyle = '#ffde78';
          c.lineWidth = 0.039;
          c.stroke(crack);
          c.fillStyle = '#ffcd64';
          c.fillRect(0.03, -0.21, 0.14, 0.21);
        }
      }
      c.restore();
    }
  for (const p of [...plan.chests, plan.event]) {
    if (!p) continue;
    glow(p.x + 0.5, p.z + 0.5, 0.85, '#201127de');
  }
  const lava = decor.indexOf(257);
  glow((lava % width) + 0.5, Math.floor(lava / width) + 0.5, 2.1, '#ff6119d9');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const ground = new T.Mesh(
    new T.PlaneGeometry(width, height).rotateX(-Math.PI / 2),
    new T.MeshLambertMaterial({ map }),
  );
  ground.position.set((width - 1) / 2, 0, (height - 1) / 2);
  ground.receiveShadow = true;
  return ground;
}
