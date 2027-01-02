import { type Model, type Vec, unit } from './geometry';
import { shape } from './heroShape';

export const sides = [-1, 1] as const;
export const ink = '#271d32',
  ivory = '#fff8e5',
  gold = '#ffbd22',
  navy = '#1b3262',
  leaf = '#4eae42',
  blush = '#ff8a91';
const signed = (x: number, e: number) => Math.sign(x) * Math.abs(x) ** e;
type Skin = (x: number, y: number) => number;

// Vary the roundness continuously, from a spherical fruit to a soft, squared mask.
// The depth function lets the face follow the same surface at oblique angles.
export function body(m: Model, c: string, [cx, cy, cz]: Vec, [w, h, d]: Vec, e = 1): Skin {
  const start = m.vertices.length;
  m.ell(c, 0, 0, 0, 1, 1, 1, 0, 0, 0, 28);
  const v = m.vertices;
  for (let i = start; i < v.length; i += 9) {
    const x = v[i]!,
      y = v[i + 1]!,
      z = v[i + 2]!;
    v[i] = cx + w * signed(x, e);
    v[i + 1] = cy + h * signed(y, e);
    v[i + 2] = cz + d * signed(z, e);
    const n = unit([signed(x, 2 - e) / w, signed(y, 2 - e) / h, signed(z, 2 - e) / d]);
    v[i + 3] = n[0];
    v[i + 4] = n[1];
    v[i + 5] = n[2];
  }
  return (x, y) =>
    cz +
    d * Math.max(0, 1 - Math.abs((x - cx) / w) ** (2 / e) - Math.abs((y - cy) / h) ** (2 / e)) ** (e / 2);
}

export function face(
  m: Model,
  skin: Skin,
  y: number,
  gap: number,
  scale = 1,
  mood: 'smile' | 'calm' | 'stern' = 'smile',
) {
  // Keep the narrow painted eyes flush with the mask, including on the far cheek.
  function mark(color: string, x: number, y: number, w: number, h: number, lift: number, e: number) {
    const start = m.vertices.length;
    m.ell(color, 0, 0, 0, 1, 1, 1, 0, 0, 0, 16);
    const v = m.vertices;
    for (let i = start; i < v.length; i += 9) {
      const u = x + w * scale * signed(v[i]!, e),
        t = y + h * scale * signed(v[i + 1]!, e);
      const n = unit([
        skin(u - 0.002, t) - skin(u + 0.002, t),
        skin(u, t - 0.002) - skin(u, t + 0.002),
        0.004,
      ]);
      v[i] = u;
      v[i + 1] = t;
      v[i + 2] = skin(u, t) + lift + 0.004 * v[i + 2]!;
      v[i + 3] = n[0];
      v[i + 4] = n[1];
      v[i + 5] = n[2];
    }
  }
  for (const s of sides) {
    const x = s * gap;
    mark(ivory, x, y, 0.086, 0.122, 0.011, 0.411);
    mark(ink, x - s * 0.022 * scale, y - 0.02 * scale, 0.045, 0.093, 0.024, 0.383);
    mark('#ffffff', x - s * 0.009 * scale, y + 0.036 * scale, 0.015, 0.018, 0.035, 1);
    if (mood === 'stern') {
      const a = x - s * 0.11 * scale,
        b = x + s * 0.124 * scale;
      m.rod(
        ink,
        [a, y + 0.075 * scale, skin(a, y + 0.075 * scale) + 0.038],
        [b, y + 0.14 * scale, skin(b, y + 0.14 * scale) + 0.029],
        0.033 * scale,
        0.02 * scale,
      );
    } else {
      const cheek = x + s * 0.135 * scale,
        h = y - 0.126 * scale;
      mark(blush, cheek, h, 0.082, 0.041, 0.011, 1);
    }
  }
  const base = y - 0.185 * scale;
  for (const s of sides) {
    let prev: Vec = [0, base, skin(0, base) + 0.016];
    for (let i = 1; i <= 4; i++) {
      const x = s * 0.098 * scale * Math.sin((i * Math.PI) / 8),
        h = base + (mood === 'smile' ? 0.057 * (1 - Math.cos((i * Math.PI) / 8)) : 0) * scale;
      const point: Vec = [x, h, skin(x, h) + 0.016];
      m.rod(ink, prev, point, 0.021 * scale);
      prev = point;
    }
  }
}

export function boots(m: Model, c: string, gap = 0.34, scale = 1) {
  for (const s of sides) {
    m.part(11);
    m.rod(c, [s * gap, 0.1 * scale, 0], [s * gap * 0.88, 0.41 * scale, 0], 0.127 * scale, 0.119 * scale);
    m.ell(c, s * gap, 0.105 * scale, 0.066 * scale, 0.181 * scale, 0.105 * scale, 0.23 * scale, 0, s * 0.12);
  }
  m.part(0);
}

export function sprout(m: Model, x: number, y: number, z: number, s: number) {
  shape(
    m,
    leaf,
    [
      [x, y, z, 0.014],
      [x + s * 0.1, y + Math.abs(s) * 0.11, z, 0.14 * Math.abs(s), 0.056],
      [x + s * 0.24, y + Math.abs(s) * 0.235, z, 0.121 * Math.abs(s), 0.048],
      [x + s * 0.367, y + Math.abs(s) * 0.312, z, 0.004],
    ],
    true,
  );
  m.rod('#a0d83b', [x, y, z + 0.037], [x + s * 0.29, y + 0.256 * Math.abs(s), z + 0.042], 0.018, 0.006);
}

export function blossom(m: Model, x: number, y: number, z: number, r: number, petal = ivory) {
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    m.ell(
      petal,
      x - Math.sin(a) * r * 0.57,
      y + Math.cos(a) * r * 0.57,
      z,
      r * 0.34,
      r * 0.5,
      r * 0.2,
      0,
      0,
      a,
    );
  }
  m.ell(gold, x, y, z + 0.18 * r, 0.31 * r, 0.31 * r, 0.18 * r);
}
