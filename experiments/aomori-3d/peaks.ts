import * as T from 'three';
import { Model, sides } from './model';

const stone = new T.DodecahedronGeometry(0.5);
const fir = new T.ConeGeometry(0.5, 1, 7);
const pool = new T.CylinderGeometry(0.5, 0.45, 1, 18);

// Successive contours meet along the same irregular edge. The snow creeps
// further down gullies, leaving the spurs of bare rock visible between them.
type Contour = [height: number, radius: number, drift: number, relief: number];
function strata(...levels: Contour[]) {
  const points: number[] = [];
  const ring = ([y, r, x, relief]: Contour) =>
    Array.from({ length: 18 }, (_, i) => {
      const a = (i * Math.PI) / 9;
      const spur = 0.13 * Math.cos(5 * a) + 0.075 * Math.sin(7 * a);
      return [
        x + Math.sin(a) * r * (1 + spur),
        y + relief * (Math.cos(6 * a) + 0.46 * Math.sin(7 * a)),
        Math.cos(a) * r * (1 + spur),
      ];
    });
  let last = ring(levels[0]!);
  for (const level of levels.slice(1)) {
    const next = ring(level);
    for (let i = 0; i < last.length; i++) {
      const j = (i + 1) % last.length;
      points.push(...last[i]!, ...last[j]!, ...next[i]!);
      if (level[1] > 0) points.push(...next[i]!, ...last[j]!, ...next[j]!);
    }
    last = next;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return geometry;
}
const treeline: Contour = [0.42, 0.54, -0.026, 0.065];
const snowline: Contour = [0.748, 0.268, 0.034, 0.096];
const slopes = strata([0, 1, 0, 0], [0.18, 0.72, -0.04, 0.029], treeline);
const scree = strata(treeline, [0.58, 0.43, 0.016, 0.024], snowline);
const snow = strata(snowline, [0.933, 0.112, 0.023, 0.028], [1, 0, 0.054, 0]);
const cliff = strata(
  [0, 0.51, 0, 0],
  [0.27, 0.45, 0.017, 0.052],
  [0.66, 0.394, -0.067, 0.039],
  [0.89, 0.31, -0.039, 0.038],
  [1, 0, -0.08, 0],
);
const seaStack = strata(
  [0, 0.55, 0, 0],
  [0.26, 0.38, 0.03, 0.019],
  [0.37, 0.42, 0.019, 0.023],
  [0.79, 0.29, -0.08, 0.054],
  [0.94, 0.17, -0.063, 0.029],
  [1, 0, -0.113, 0],
);

function pine(m: Model, x: number, y: number, z: number, h: number) {
  m.part(fir, 0x1c5943, x, y + h * 0.39, z, h * 0.64, h * 0.82, h * 0.64);
  m.part(fir, 0x398055, x, y + h * 0.69, z, h * 0.52, h * 0.68, h * 0.52);
}

function mountain(range: boolean) {
  const m = new Model();
  const peak = (x: number, z: number, w: number, h: number, d: number, angle: number) => {
    for (const [shape, color] of [
      [slopes, 0x46804b],
      [scree, 0x777a76],
      [snow, 0xf7fcff],
    ] as const)
      m.part(shape, color, x, 0, z, w, h, d).rotation.y = angle;
  };
  if (range) {
    peak(-1.11, -0.1, 1.05, 1.58, 0.91, -0.8);
    peak(0.96, -0.28, 1.24, 1.82, 0.9, 0.54);
    peak(-0.13, 0.02, 1.46, 2.45, 1.06, 0.04);
  } else {
    peak(0, -0.06, 2.07, 2.85, 1.12, 0);
    peak(-0.44, -0.05, 0.8, 2.14, 0.61, 0.78);
    peak(0.34, -0.055, 0.78, 2.36, 0.61, -0.58);
  }
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.285,
      z = 0.65 + 0.127 * Math.cos(i * 2);
    m.part(stone, i % 2 ? 0x618d3f : 0x598641, x, 0.13, z, 0.78, 0.48, 0.62);
    if (i % 3 !== 0) pine(m, x, 0.25, z + 0.089, 0.42 + 0.14 * Math.sin(i));
  }
  return m;
}

function coast(white: boolean) {
  const m = new Model();
  if (white) {
    for (const [x, z, w, h] of [
      [-1.65, 0.13, 0.62, 1.06],
      [-1, -0.12, 1.05, 2.48],
      [-0.34, 0.12, 0.83, 1.68],
      [0.39, -0.26, 1.14, 2.86],
      [1, 0.11, 0.79, 2.06],
      [1.62, -0.02, 0.85, 1.48],
    ] as const) {
      m.part(seaStack, x > 0 ? 0xeee7d7 : 0xe1dcd2, x, 0, z, w, h, 1.5).rotation.y = x;
      m.part(seaStack, 0xc6bcad, x + 0.12, 0, z + 0.43, w * 0.69, h * 0.69, 0.77).rotation.y = -x;
      m.part(stone, 0x938d84, x, 0.061, z + 0.57, w, 0.49, 0.8);
    }
  } else {
    for (const s of sides) {
      m.part(cliff, 0x5a635a, s * 0.57, 0, -0.2, 2.5, 1.04, 1.63);
      m.part(stone, 0x699545, s * 0.6, 0.82, -0.17, 1.75, 0.61, 1.25);
      for (let i = 0; i < 3; i++) {
        const x = s * (0.49 + i * 0.44),
          y = 1.39 + 0.23 * Math.sin(i * 2),
          z = 0.3 - i * 0.3;
        for (const wing of sides)
          m.beam(0xfffcf1, [x, y, z], [x + wing * 0.19, y + 0.087, z - 0.06], 0.049, 0.094);
      }
    }
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.405,
      z = 0.71 + Math.cos(i * 2) * 0.156;
    m.part(stone, white ? 0xbdb9b2 : 0x57585a, x, 0.113, z, 0.58, 0.31 + 0.16 * Math.sin(i), 0.58);
    m.part(stone, 0xcbeee8, x + 0.07, 0.033, z + 0.217, 0.6, 0.088, 0.37);
  }
  return m;
}

// A vertical cross-section gives the lip of each cascade a curved overhang.
const profile = new T.Shape();
profile.moveTo(-0.56, 1);
profile.lineTo(-0.19, 1);
profile.quadraticCurveTo(0.01, 1.01, 0.021, 0.831);
profile.lineTo(0.21, 0);
profile.lineTo(-0.06, 0);
profile.lineTo(-0.2, 0.83);
profile.lineTo(-0.56, 0.83);
profile.closePath();
const curtain = new T.ExtrudeGeometry(profile, { depth: 1, curveSegments: 5, bevelEnabled: false })
  .translate(0, 0, -0.5)
  .rotateY(-Math.PI / 2);

function falls(tall: boolean) {
  const m = new Model();
  const height = tall ? 3.13 : 1.36;
  for (let i = -3; i <= 3; i++) {
    const h = height * (0.98 + 0.064 * Math.sin(i * 3.84));
    const x = i * 0.504;
    m.part(cliff, i % 2 ? 0x6d6d61 : 0x777a66, x, 0, -0.48, 1.18, h, 1.48);
    if (Math.abs(i) >= (tall ? 1 : 3)) {
      m.part(stone, 0x689348, x, h * 0.91, -0.48, 0.92, 0.39, 0.82);
      pine(m, x, h * 0.93, -0.46, 0.83 + 0.28 * Math.sin(i * 2));
      m.part(cliff, 0x686556, x, 0, 0.12, 0.87, h * 0.63, 0.93);
      m.part(stone, 0x5c8640, x, h * 0.54, 0.12, 0.82, 0.49, 0.92);
    }
  }
  function drop(x: number, y: number, z: number, w: number, h: number, n: number) {
    m.part(pool, 0x339a9a, x, y + 0.035, z + 0.18, w + 0.43, 0.115, 0.89);
    for (let i = 0; i < n; i++) {
      const dx = x + w * ((i + 0.5) / n - 0.5),
        edge = z + 0.038 * Math.sin(4 * i);
      m.part(
        curtain,
        [0x88d3dc, 0xd1f4f1, 0x64c4d5, 0xb1ebe9][i % 4]!,
        dx,
        y + 0.058,
        edge,
        w / n + 0.012,
        h,
        0.89,
      );
      m.part(stone, 0xedfcf7, dx, y + 0.135, edge + 0.204, w / n + 0.16, 0.216 + 0.05 * Math.sin(i), 0.31);
      if (i % 2 === 0)
        m.beam(0xebfffd, [dx, y + h * 0.84, edge + 0.035], [dx, y + h * 0.19, edge + 0.18], 0.031);
    }
  }
  if (tall) {
    drop(-0.15, 1.76, -0.04, 0.811, 1.39, 6);
    drop(0.061, 0.85, 0.299, 0.934, 0.972, 6);
    drop(-0.066, 0, 0.642, 1.164, 0.94, 8);
  } else drop(0, 0, 0.348, 2.97, 1.359, 19);
  for (const s of sides)
    for (let i = 0; i < 4; i++) {
      const x = s * ((tall ? 0.83 : 1.56) + 0.142 * i);
      m.part(
        stone,
        i % 2 ? 0x70776c : 0x898577,
        x,
        0.223 + i * 0.09,
        0.88 - i * 0.22,
        0.67,
        0.604 + i * 0.22,
        0.68,
      );
      m.part(stone, 0x7aab49, x, 0.419 + i * 0.204, 0.88 - i * 0.22, 0.49, 0.211, 0.47);
    }
  return m;
}

export function peaks(id: string): Model | undefined {
  switch (id) {
    case 'aomori-hakkoda':
      return mountain(true);
    case 'aomori-iwaki':
      return mountain(false);
    case 'aomori-hotokegaura':
      return coast(true);
    case 'aomori-kabushima-rock':
      return coast(false);
    case 'aomori-choshi-falls':
      return falls(false);
    case 'aomori-kumoi-falls':
      return falls(true);
    default:
      return;
  }
}
