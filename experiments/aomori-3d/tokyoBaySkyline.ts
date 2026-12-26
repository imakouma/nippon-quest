import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, SphereGeometry } from 'three';
import { Model, glass, ivory, sides, silver, slate } from './model';

const brick = 0xb55338,
  stone = 0xe9dcc0,
  copper = 0x3f6464;
const hip = new CylinderGeometry(0.31, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const dome = new SphereGeometry(0.5, 14, 7, 0, 2 * Math.PI, 0, Math.PI / 2);
const funnel = new CylinderGeometry(0.5, 0.33, 1, 16);

// The red-brick station has two domed ticket halls flanking a lower imperial entrance.
export function marunouchi() {
  const m = new Model();
  m.box(0xaba49a, 0, 0.08, 0, 6.6, 0.16, 2.4);
  m.box(brick, 0, 1, 0, 6.25, 1.8, 1.35);
  m.part(hip, slate, 0, 2.07, 0, 6.45, 0.4, 1.57);
  for (const sign of sides) {
    const x = sign * 2.42;
    m.post(brick, x, 1.12, 0, 1.73, 2.1);
    m.part(dome, slate, x, 2.28, 0, 1.96, 2.02, 1.96);
    m.post(ivory, x, 3.24, 0, 0.28, 0.35);
    m.post(slate, x, 3.43, 0, 0.4, 0.09);
    m.post(0xc99850, x, 3.58, 0, 0.065, 0.29);
    for (const y of [0.17, 0.86, 1.43, 1.95, 2.25]) m.post(stone, x, y, 0, 1.81, 0.085);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6,
        dx = Math.sin(a),
        dz = Math.cos(a);
      m.box(glass, x + 0.87 * dx, 1.39, 0.87 * dz, 0.22, 0.92, 0.07).rotation.y = a;
      m.box(stone, x + 0.87 * dx, 1.39, 0.87 * dz, 0.29, 0.07, 0.08).rotation.y = a;
      m.beam(0x8e9b9d, [x + 0.97 * dx, 2.29, 0.97 * dz], [x + 0.72 * dx, 2.95, 0.72 * dz], 0.049);
    }
    for (let i = -7; i <= 7; i++) {
      for (const y of [0.51, 1.14, 1.69]) m.box(glass, i * 0.228, y, sign * 0.688, 0.137, 0.31, 0.047);
      if (i % 2 === 0) m.box(stone, i * 0.226, 0.99, sign * 0.706, 0.055, 1.78, 0.06);
    }
    for (const y of [0.85, 1.43, 1.94]) m.box(stone, 0, y, sign * 0.709, 3.47, 0.058, 0.094);
    for (const x of [-2.42, 0, 2.42]) {
      m.box(0x4d3531, x, 0.51, sign * 0.87, 0.47, 0.77, 0.12);
      m.box(copper, x, 0.94, sign * 1.02, 1.08, 0.09, 0.62);
      for (const dx of sides) m.post(ivory, x + dx * 0.4, 0.49, sign * 1.21, 0.06, 0.87);
    }
  }
  m.box(brick, 0, 1.26, 0, 1.18, 2.18, 1.69);
  m.part(hip, slate, 0, 2.63, 0, 1.49, 0.6, 1.95);
  for (const s of sides) {
    m.box(stone, 0, 2.17, 0.86 * s, 1.25, 0.126, 0.12);
    for (const x of [-0.35, 0, 0.35]) m.box(glass, x, 1.59, 0.86 * s, 0.215, 0.61, 0.08);
  }
  return m;
}

export function broadcast(skytree: boolean) {
  const m = new Model();
  const red = 0xe64423;
  const ribs = skytree ? 9 : 4;
  const levels = skytree
    ? [1.12, 0.94, 0.79, 0.67, 0.59, 0.52, 0.45, 0.39, 0.32]
    : [1.54, 1, 0.66, 0.5, 0.4, 0.33, 0.24, 0.15, 0.08];
  const step = skytree ? 0.91 : 0.76;
  const point = (j: number, i: number): [number, number, number] => {
    const a = (2 * Math.PI * j) / ribs + Math.PI / 4;
    return [Math.sin(a) * levels[i]!, i * step, Math.cos(a) * levels[i]!];
  };
  m.post(0x9b978f, 0, 0.075, 0, skytree ? 2.73 : 3.38, 0.15);
  for (let i = 0; i < 8; i++) {
    const c = skytree ? 0xe4eff7 : i === 2 || i === 5 || i === 7 ? ivory : red;
    for (let j = 0; j < ribs; j++) {
      const p = point(j, i);
      m.beam(c, p, point(j, i + 1), skytree ? 0.086 : 0.154);
      m.beam(c, p, point(j + 1, i), 0.074);
      m.beam(c, p, point(j + (i % 2 ? 1 : -1), i + 1), 0.055);
      if (!skytree) m.beam(c, p, point(j + (i % 2 ? -1 : 1), i + 1), 0.055);
    }
  }
  if (skytree) m.post(0x7795ac, 0, 3.72, 0, 0.48, 7.44);
  else {
    m.box(stone, 0, 0.39, 0, 1.49, 0.67, 1.4);
    for (const s of sides) m.box(glass, 0, 0.49, s * 0.708, 1.31, 0.27, 0.057);
  }
  for (const [y, w] of (skytree
    ? [
        [4.64, 2.2],
        [6.46, 1.41],
      ]
    : [
        [2.47, 1.8],
        [4.64, 1.02],
      ]) as [number, number][]) {
    if (skytree) {
      m.part(funnel, silver, 0, y - 0.24, 0, w, 0.46, w);
      m.post(0x375d84, 0, y + 0.08, 0, w, 0.26);
      m.post(ivory, 0, y + 0.26, 0, w + 0.1, 0.12);
    } else {
      m.box(0x384e67, 0, y, 0, w, 0.37, w);
      for (const s of sides) m.box(red, 0, y + s * 0.2, 0, w + 0.08, 0.094, w + 0.08);
    }
  }
  for (let i = 0; i < 6; i++)
    m.post(skytree ? silver : i % 2 ? red : ivory, 0, step * 8 + i * 0.29 + 0.12, 0, 0.22 - i * 0.023, 0.33);
  return m;
}

export function highrise(kind: 'landmark' | 'metro' | 'mori' | 'sunshine') {
  const m = new Model();
  const landmark = kind === 'landmark',
    twins = kind === 'metro';
  m.box(0x969da4, 0, 0.145, 0, 3.29, 0.29, 2.65);
  const h = landmark ? 5.65 : twins ? 6.3 : kind === 'mori' ? 4.75 : 7.2;
  for (let i = 0; i < 15; i++) {
    const w = landmark
      ? 2.01 + 0.78 * Math.pow(1 - i / 14, 3) + Math.max(0, i - 12) * 0.16
      : twins
        ? 2.72
        : 2.31;
    const y = 0.25 + ((i + 0.5) * h) / 15;
    const t = h / 15;
    if (kind === 'mori') {
      m.post(0x385e77, 0, y, 0, w, t);
      m.post(silver, 0, y + t * 0.39, 0, w + 0.07, t * 0.24);
    } else {
      const gap = twins && i >= 9;
      for (const dx of gap ? [-0.78, 0.78] : [0]) {
        const width = gap ? 1.15 : w;
        m.box(glass, dx, y, 0, width, t, 1.71);
        m.box(landmark ? 0xddd8ce : silver, dx, y + t * 0.26, 0, width + 0.05, t * 0.49, 1.76);
        for (const s of sides)
          m.box(landmark ? stone : silver, dx + s * (width * 0.5 - 0.13), y, 0, 0.29, t, 1.92);
      }
    }
  }
  if (kind === 'mori')
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      m.post(silver, 1.15 * Math.cos(a), h * 0.51, 1.15 * Math.sin(a), 0.072, h);
    }
  if (landmark)
    for (const s of sides)
      for (const z of [-0.7, 0.7]) {
        m.box(stone, 1.08 * s, h + 0.43, z, 0.42, 0.59, 0.47);
        m.box(0x759ba4, 1.08 * s, h + 0.74, z, 0.45, 0.064, 0.51);
      }
  if (twins)
    for (const s of sides) {
      m.box(0xa0aaac, s * 0.78, h + 0.53, 0, 0.94, 0.61, 1.27);
      m.post(slate, s * 0.78, h + 1, 0, 0.06, 0.6);
    }
  m.box(0xbac2bc, 0, 0.52, 1.05, 1.02, 0.53, 0.47);
  m.box(glass, 0, 0.51, 1.29, 0.65, 0.48, 0.08);
  return m;
}

// A curved curtain wall and a vaulted glasshouse share ribs, but follow different plans.
export function glazing(kind: 'garden' | 'art' | 'forum' | 'pacifico') {
  const m = new Model();
  const garden = kind === 'garden',
    forum = kind === 'forum',
    wave = kind === 'art';
  m.box(0xb5ac99, 0, 0.075, 0, 4.56, 0.15, 2.1);
  for (let i = 0; i < 21; i++) {
    const x = (i - 10) * 0.2;
    const d = forum ? 0.22 + 1.69 * (1 - (x * x) / 4.6) : wave ? 1.42 + 0.49 * Math.sin(x * 2.2) : 1.74;
    const h = garden ? 0.71 : wave ? 1.69 : forum ? 1.45 : 2.8 - (x + 2) * (x + 2) * 0.107;
    const z = wave ? d * 0.5 - 0.85 : 0;
    m.box(i % 2 ? 0x4f94a0 : 0x63a5b8, x, h * 0.5 + 0.14, z, 0.203, h, d);
    m.box(ivory, x, h + 0.16, z, 0.21, 0.12, d + 0.14);
    for (const side of sides) {
      m.box(ivory, x, h * 0.5 + 0.14, z + side * d * 0.5, 0.03, h, 0.04);
      m.box(glass, x, h * 0.57, z + side * d * 0.51, 0.2, 0.058, 0.055);
    }
    if (garden)
      for (let j = 0; j < 10; j++) {
        const a = ((j + 0.5) * Math.PI) / 10;
        m.box(
          i % 3 ? 0x82c6cb : ivory,
          x,
          h + 0.17 + 0.88 * Math.sin(a),
          0.9 * Math.cos(a),
          0.206,
          0.084,
          0.31,
        ).rotation.x = Math.PI / 2 - a;
      }
  }
  m.box(0x254b51, 0, 0.49, 1, 0.79, 0.75, 0.4);
  m.box(garden ? copper : ivory, 0, 0.95, 1.06, 1.12, 0.1, 0.62);
  if (garden)
    for (const s of sides)
      for (let i = 0; i < 5; i++)
        m.oval(i % 2 ? 0x348755 : 0x7ba336, s * (0.78 + i * 0.32), 0.25, 0.91, 0.49, 0.47, 0.41);
  return m;
}

// Yoyogi's ridge hangs between two masts. The eaves sweep in opposite directions.
export function yoyogi() {
  const m = new Model();
  m.oval(0xaaa494, 0, 0.12, 0, 4.92, 0.22, 2.61);
  m.oval(glass, 0, 0.45, 0, 4.22, 0.83, 2.26);
  const point = (side: number, i: number, t: number): [number, number, number] => {
    const u = i / 12 - 1;
    return [
      u * 2.22 + side * t * 0.32,
      1.45 + 0.65 * u * u - t * (0.94 + 0.73 * u * u) + 0.17 * t * t,
      side * t * 1.25 * Math.sqrt(1 - u * u) + u * 0.17,
    ];
  };
  for (const s of sides) {
    const vertices: number[] = [],
      indices: number[] = [];
    for (let i = 0; i <= 24; i++) {
      for (let j = 0; j <= 4; j++) {
        vertices.push(...point(s, i, j / 4));
        if (i && j) {
          const n = i * 5 + j;
          const face = [n - 6, n - 5, n, n - 6, n, n - 1];
          indices.push(...(s > 0 ? face : face.reverse()));
        }
      }
      m.beam(0x74868c, point(s, i, 0), point(s, i, 1), 0.03);
      if (i) m.beam(ivory, point(s, i - 1, 1), point(s, i, 1), 0.071);
    }
    const wing = new BufferGeometry();
    wing.setAttribute('position', new Float32BufferAttribute(vertices, 3));
    wing.setIndex(indices);
    wing.computeVertexNormals();
    m.part(wing, 0x476777, 0, 0, 0);
    m.box(stone, 2.21 * s, 1.21, 0.17 * s, 0.19, 2.42, 0.38);
    m.beam(0x89989a, [2.2 * s, 2.34, 0.17 * s], [2.54 * s, 0.23, -0.35 * s], 0.065);
  }
  for (let i = 1; i <= 24; i++) m.beam(ivory, point(1, i - 1, 0), point(1, i, 0), 0.08);
  return m;
}
