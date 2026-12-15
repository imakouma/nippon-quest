import * as T from 'three';
import { createRng } from '../../src/core/rng';
import { height, obstacles, terrain, walkable, trees, riverCenter } from './walk';
import type { Scenery } from './scenery';

const range = 21;
const diameter = range * 2 + 1;
const unit = 36;
const center = diameter / 2;
const cube = new T.BoxGeometry();
const leaf = new T.SphereGeometry(0.5, 6, 4);
const tuft = new T.ConeGeometry(0.5, 1, 4);
const soil = [0x905131, 0xb86639, 0xda8953, 0xffc679, 0xe69353, 0x9ac337];

function onPath(x: number, z: number) {
  return (
    Math.abs(z) < 0.89 ||
    (Math.abs(x + 1) < 0.74 && z < 0) ||
    (Math.abs(x + 4.5) < 0.69 && z < 0 && z > -3) ||
    (Math.abs(x) < 0.88 && z > 0) ||
    Math.abs(z + 7) < 0.69 ||
    (Math.abs(x - 8) < 0.65 && z > 0)
  );
}

function paintGround() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = diameter * unit;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const rng = createRng('orchard:turf');
  ctx.scale(unit, unit);
  ctx.translate(center, center);
  ctx.fillStyle = '#98d644';
  ctx.fillRect(-center, -center, diameter, diameter);
  const spot = (x: number, z: number, radius: number, color: string) => {
    const grad = ctx.createRadialGradient(x, z, 0, x, z, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(x - radius, z - radius, radius * 2, radius * 2);
  };
  for (let i = 0; i < 1000; i++) {
    spot(
      rng.next() * diameter - center,
      rng.next() * diameter - center,
      rng.next() * 1.9 + 0.35,
      rng.pick(['#348f3988', '#bedf434f', '#e6f6656a']),
    );
  }
  for (let i = 0; i < 12500; i++) {
    const x = rng.next() * diameter - center,
      z = rng.next() * diameter - center;
    if (!onPath(x, z)) continue;
    ctx.fillStyle = rng.pick(['#d99c51', '#efb968', '#ffce7c']);
    ctx.beginPath();
    ctx.arc(x, z, 0.04 + rng.next() * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#efb96c';
  ctx.lineJoin = 'round';
  for (const [x, z, u, v, w] of [
    [-22, 0, 22, 0, 1.64],
    [-1, -22, -1, 0, 1.38],
    [-4.5, -2, -4.5, 0, 1.3],
    [0, 0, 0, 22, 1.6],
    [-22, -7, 22, -7, 1.26],
    [8, 0, 8, 22, 1.21],
  ] as const) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, z);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  for (let i = 0; i < 21000; i++) {
    const x = rng.next() * diameter - center,
      z = rng.next() * diameter - center;
    const path = onPath(x, z);
    ctx.fillStyle = path
      ? rng.pick(['#fddd9f', '#d8974f99', '#ffcd7c'])
      : rng.pick(['#509b324a', '#ebf95a57', '#c3e5509c']);
    const r = 0.035 + rng.next() ** 3 * 0.115;
    ctx.beginPath();
    ctx.ellipse(x, z, r, r * 0.59, rng.next() - 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const { x, z } of obstacles) spot(x, z, 0.78, '#3445139c');
  for (const [x, z] of trees) spot(x + 0.22, z, 1.6, '#164a256b');
  for (let x = -range; x <= range; x++)
    for (let z = -range; z <= range; z++) {
      if (terrain(x, z) === 'hill' && terrain(x, z + 1) === 'meadow') spot(x, z + 0.5, 1.24, '#24441578');
      if (Math.abs(x - riverCenter(z)) === 1) spot(x, z, 1.31, '#298f3a88');
    }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  return map;
}

export function buildGround(world: Scenery) {
  const rng = createRng('orchard:blossoms');
  const positions: number[] = [],
    uvs: number[] = [];
  const grid: number[] = [];
  const put = world.put.bind(world);
  const colors = [0xfffbda, 0xffbc18, 0xff7350, 0xff93ac, 0xc498ff];
  function flowers(x: number, y: number, z: number) {
    const color = rng.pick(colors);
    for (let j = 0; j < 4; j++) {
      const dx = x + rng.next() * 0.61 - 0.3,
        dz = z + rng.next() * 0.49 - 0.25;
      const h = 0.16 + rng.next() * 0.22;
      put(leaf, 0x488e27, dx, y + h * 0.48, dz, 0.058, h * 1.22, 0.07);
      for (const side of [-1, 1])
        put(leaf, 0x62ad30, dx + side * 0.064, y + 0.1, dz, 0.087, 0.25, 0.088, -side * 0.71);
      for (let k = 0; k < 5; k++) {
        const a = (Math.PI * 2 * k) / 5;
        put(
          leaf,
          color,
          dx + 0.063 * Math.cos(a),
          y + h + 0.046 * Math.sin(a),
          dz - 0.039 * Math.sin(a),
          0.119,
          0.094,
          0.093,
        );
      }
      put(leaf, 0xffbd19, dx, y + h + 0.024, dz + 0.032, 0.092, 0.097, 0.094);
    }
  }
  for (let x = -range; x <= range; x++)
    for (let z = -range; z <= range; z++) {
      const kind = terrain(x, z);
      const y = height(x, z);
      const corners = [
        [x - 0.5, z - 0.5],
        [x - 0.5, z + 0.5],
        [x + 0.5, z + 0.5],
        [x + 0.5, z - 0.5],
      ] as const;
      if (walkable({ x, z })) {
        for (let i = 0; i < 4; i++) {
          const [a, b] = corners[i]!,
            [c, d] = corners[(i + 1) % 4]!;
          grid.push(a, y + 0.035, b, c, y + 0.035, d);
        }
      }
      if (kind === 'water' || kind === 'bridge' || kind === 'stairs') continue;
      for (const i of [0, 1, 2, 0, 2, 3]) {
        const [a, b] = corners[i]!;
        positions.push(a, y, b);
        uvs.push(0.5 + a / diameter, 0.5 - b / diameter);
      }
      const exposed = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dz]) => {
        const other = terrain(x + dx!, z + dz!);
        return other === 'stairs' || other === 'water' || other === 'bridge' || height(x + dx!, z + dz!) < y;
      });
      if (exposed) {
        const total = y + 0.54;
        const bands = y > 0 ? soil : [0xa3552a, 0xd68448, 0x91c831];
        let base = -0.54;
        bands.forEach((color, i) => {
          const h = i === bands.length - 1 ? 0.16 : (total - 0.16) / (bands.length - 1);
          put(cube, color, x, base + h / 2 - 0.004, z, 1, h, 1);
          base += h;
        });
        if (y > 0 && terrain(x, z + 1) === 'meadow') {
          for (let j = 0; j < 7; j++) {
            put(
              leaf,
              0xf6b96c,
              x + rng.next() - 0.5,
              y - 0.24 - rng.next() * 0.2,
              z + 0.502,
              0.036 + rng.next() * 0.11,
              0.049,
              0.013,
            );
          }
        }
      }
      if (
        Math.abs(x) > 14 ||
        Math.abs(z) > 12 ||
        onPath(x, z) ||
        obstacles.some((p) => p.x === x && p.z === z)
      )
        continue;
      if (rng.chance(0.22)) flowers(x, y, z);
      for (let k = 0; k < 3; k++) {
        const a = x + rng.next() - 0.5,
          b = z + rng.next() - 0.5;
        if (onPath(a, b)) continue;
        for (let j = -1; j <= 1; j++) {
          put(
            tuft,
            rng.pick([0x6cb136, 0x7bbb29, 0xc4e944]),
            a + j * 0.05,
            y + 0.043,
            b,
            0.063,
            0.13 + rng.next() * 0.107,
            0.047,
            -j * 0.53,
          );
        }
      }
    }
  const surface = new T.BufferGeometry();
  surface.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  surface.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  surface.computeVertexNormals();
  const grass = new T.Mesh(surface, new T.MeshLambertMaterial({ map: paintGround() }));
  grass.receiveShadow = true;
  const guide = new T.LineSegments(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(grid, 3)),
    new T.LineBasicMaterial({ color: 0xfffee3, transparent: true, opacity: 0.71 }),
  );
  guide.visible = false;
  return { grass, guide };
}
