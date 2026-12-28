import * as T from 'three';
import { createRng } from '../../../src/core/rng';
import type { DungeonPlan } from './plan';

// Draw reflections directly on the map so the ripples keep their orientation as the camera turns.
export function cavernFloor(plan: DungeonPlan) {
  const { id, width, height, wall, background, decor } = plan;
  const ice = id === 'yamagata',
    sea = id === 'miyagi';
  const tones = ice
    ? ['#97c9ef', '#aedcf4', '#9fd5f1', '#a5d9ef']
    : sea
      ? ['#458e9a', '#4d9d9e', '#4e9a9a', '#49959a']
      : ['#546896', '#53759d', '#586e96', '#5c7298'];
  const rng = createRng(id + ':shore');
  const canvas = document.createElement('canvas');
  const scale = 48;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  c.fillStyle = ice ? '#597dae' : sea ? '#235368' : '#31395a';
  c.fillRect(0, 0, width, height);
  function halo(x: number, z: number, r: number, color: string) {
    const light = c.createRadialGradient(x, z, 0, x, z, r);
    light.addColorStop(0, color);
    light.addColorStop(1, color.slice(0, 7) + '00');
    c.fillStyle = light;
    c.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  const joints = Array.from({ length: height + 1 }, (_, z) =>
    Array.from(
      { length: width + 1 },
      (_, x) => [x + rng.next() * 0.27 - 0.135, z + rng.next() * 0.29 - 0.145] as const,
    ),
  );
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (wall(x, z)) continue;
      const [a, b, d, e] = [joints[z]![x]!, joints[z]![x + 1]!, joints[z + 1]![x + 1]!, joints[z + 1]![x]!];
      const shape = new Path2D();
      shape.moveTo(...a);
      shape.lineTo(...b);
      shape.lineTo(...d);
      shape.lineTo(...e);
      shape.closePath();
      c.fillStyle = rng.pick(tones);
      c.fill(shape);
      c.lineWidth = 0.018;
      c.strokeStyle = ice ? '#669dd976' : '#27375766';
      c.stroke(shape);
      c.strokeStyle = '#c4ffff66';
      c.lineWidth = 0.013;
      c.beginPath();
      c.moveTo(a[0] + 0.05, a[1] + 0.045);
      c.lineTo(b[0] - 0.1, b[1] + 0.04);
      c.stroke();
      for (let i = 0; i < 23; i++) {
        c.fillStyle = rng.chance(0.5) ? '#21346522' : '#dbffff38';
        c.fillRect(
          x + rng.next(),
          z + rng.next(),
          0.021 + 0.119 * rng.next() ** 3,
          0.022 + rng.next() * 0.018,
        );
      }
    }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (wall(x, z)) continue;
      const gid = background[z * width + x],
        obj = decor[z * width + x];
      c.save();
      c.translate(x + 0.5, z + 0.5);
      for (let k = 0; k < 4; k++) {
        if (wall(x + Math.round(Math.sin((k * Math.PI) / 2)), z - Math.round(Math.cos((k * Math.PI) / 2)))) {
          const shadow = c.createLinearGradient(0, -0.51, 0, 0.34);
          shadow.addColorStop(0, '#141e49cc');
          shadow.addColorStop(0.4, '#15275850');
          shadow.addColorStop(1, '#132b5000');
          c.fillStyle = shadow;
          c.fillRect(-0.52, -0.51, 1.04, 0.85);
          if (sea) {
            for (let i = 0; i < 10; i++) {
              c.fillStyle = i % 2 ? '#c9fff492' : '#5debe5c2';
              c.fillRect(rng.next() - 0.57, -0.464 + 0.171 * rng.next(), 0.04 + rng.next() * 0.18, 0.035);
            }
          }
        }
        c.rotate(Math.PI / 2);
      }
      if (ice) {
        if (gid === 43 || rng.chance(0.26)) {
          c.save();
          c.rotate(-0.58);
          c.fillStyle = '#e6ffff63';
          c.fillRect(-0.34, -0.062, 0.72, 0.046);
          c.fillRect(-0.17, 0.044, 0.53, 0.086);
          c.restore();
        }
        if (gid === 43) {
          halo(0.16, -0.16, 0.49, '#f3ffffa2');
          c.fillStyle = '#ffffff';
          c.fillRect(0.03, -0.19, 0.26, 0.042);
          c.fillRect(0.139, -0.31, 0.042, 0.27);
        }
      } else {
        const wet = gid === 47 || gid === 250;
        if (wet) {
          halo(0, 0, 0.74, sea ? '#53edcad1' : '#3c91ffd9');
          c.beginPath();
          c.ellipse(0, 0, 0.35, 0.19, -0.14, 0, Math.PI * 2);
          c.fillStyle = sea ? '#8fffe29e' : '#439defcb';
          c.fill();
        }
        for (let i = 0; i < (wet ? 5 : 2); i++) {
          const px = rng.next() * 0.69 - 0.35,
            pz = rng.next() * 0.82 - 0.41;
          c.strokeStyle = wet ? '#d9ffffb2' : '#b0f0ff5b';
          c.lineWidth = 0.026;
          c.beginPath();
          c.moveTo(px, pz);
          c.quadraticCurveTo(px + 0.109, pz + 0.04, px + 0.23, pz - 0.026);
          c.stroke();
        }
      }
      if (obj) halo(0, 0.035, 0.73, '#141333e5');
      c.restore();
    }
  for (const { x, z } of plan.chests) halo(x + 0.5, z + 0.52, 0.8, '#171532b3');
  decor.forEach((gid, n) => {
    if (!gid) return;
    const x = (n % width) + 0.5,
      z = Math.floor(n / width) + 0.5;
    if (gid === 54) halo(x, z + 0.72, 1.77, '#ff9b489d');
    if (gid === 59) halo(x, z, 1.61, '#ffd5699f');
    if (gid === 55) halo(x, z, 1.35, '#963bfbb3');
    if (gid === 268 || gid === 58) halo(x, z, 1.12, '#00e6ff91');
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
