import {
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
} from 'three';
import { Model, sides } from './model';

const cedar = new ConeGeometry(0.5, 1, 7);
const crag = new DodecahedronGeometry(0.5);
const crater = new CylinderGeometry(0.34, 0.5, 1, 20);
const water = new CylinderGeometry(0.5, 0.48, 1, 24);
type Point = [number, number, number];

// A common radial profile keeps the snow tongues tangent to the volcanic slopes.
// The final two rings fold inwards to form the lip and hollow of the crater.
function contour(y: number, variation: number, radius?: number): Point[] {
  return Array.from({ length: 48 }, (_, i) => {
    const a = (i * Math.PI) / 24;
    const gullies = 0.54 * Math.cos(13 * a) + 0.29 * Math.sin(17 * a) + 0.17 * Math.sin(7 * a);
    const h = y + variation * gullies;
    const r =
      radius ??
      (0.271 + 1.55 * (1 - h) + 0.679 * (1 - h) ** 4) * (1 + 0.028 * Math.sin(9 * a) + 0.018 * gullies);
    return [Math.sin(a) * r, h * 2.917, 0.635 * Math.cos(a) * r];
  });
}
function band(...rings: Point[][]) {
  const points: number[] = [];
  for (let k = 1; k < rings.length; k++) {
    const lower = rings[k - 1]!,
      upper = rings[k]!;
    for (let i = 0; i < lower.length; i++) {
      const j = (i + 1) % lower.length;
      points.push(...lower[i]!, ...lower[j]!, ...upper[i]!);
      if (upper[i]![0] !== 0 || upper[i]![2] !== 0) points.push(...upper[i]!, ...lower[j]!, ...upper[j]!);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(points, 3));
  shape.computeVertexNormals();
  return shape;
}
const base = contour(0, 0),
  trees = contour(0.182, 0.036),
  lava = contour(0.354, 0.043),
  ice = contour(0.641, 0.145),
  summit = contour(0.988, 0.014),
  rim = contour(0.986, 0.011, 0.196);
const foot = band(base, contour(0.067, 0.026), trees);
const timberline = band(trees, lava),
  scree = band(lava, contour(0.479, 0.012), ice);
const snow = band(ice, contour(0.814, 0.022), summit, rim);
const hollow = band(rim, contour(0.936, 0, 0.147), contour(0.926, 0, 0));

function pine(m: Model, x: number, y: number, z: number, h: number) {
  m.post(0x573925, x, y + h * 0.17, z, h * 0.105, h * 0.34);
  m.part(cedar, 0x14533e, x, y + h * 0.48, z, h * 0.615, h * 0.729, h * 0.615);
  m.part(cedar, 0x317852, x, y + h * 0.689, z, h * 0.474, h * 0.66, h * 0.474);
}

export function fuji(south: boolean) {
  const m = new Model();
  const peak = new Model();
  peak.part(foot, 0x3b8159, 0, 0, 0);
  peak.part(timberline, 0x415f74, 0, 0, 0);
  peak.part(scree, 0x586f92, 0, 0, 0);
  peak.part(snow, 0xf6faff, 0, 0, 0).name = 'snow';
  peak.part(hollow, 0x69788c, 0, 0, 0);
  if (south) peak.rotation.y = Math.PI;
  m.add(peak);
  if (south) {
    const vent = new Model();
    vent.name = 'hoei';
    vent.part(crater, 0x826457, 0, 0, 0, 1.33, 0.54, 0.925);
    vent.part(water, 0x463e46, 0, 0.27, 0, 0.715, 0.015, 0.487);
    vent.rotation.z = -0.426;
    vent.rotation.x = 0.387;
    vent.position.set(1.046, 0.986, 0.514);
    m.add(vent);
  } else {
    m.part(water, 0x257eaa, 0, 0.015, 1.23, 4.23, 0.11, 1.19).name = 'lake';
    for (let i = -5; i <= 5; i++) {
      m.oval(
        i % 2 ? 0x70cad8 : 0xc4ecf2,
        i * 0.285,
        0.073,
        1.51 + Math.sin(i * 6.72) * 0.126,
        0.22 + (i % 3) * 0.041,
        0.014,
        0.046,
      );
    }
  }
  for (let i = 0; i < 21; i++) {
    const a = (i - 10) * 0.145,
      r = 2.025 + 0.129 * Math.sin(i * 2.5);
    if (Math.abs(i) < 3 && !south) continue;
    pine(m, Math.sin(a) * r, 0.136, 0.635 * Math.cos(a) * r, 0.36 + 0.105 * Math.cos(i * 4.1));
  }
  return m;
}

export function lake(i: number) {
  const m = new Model();
  const width = 4.06 + 0.38 * Math.sin(i),
    depth = 1.95 + 0.39 * Math.cos(2 * i);
  const hue = [0x2b879a, 0x358dc2, 0x1f998b, 0x3079a8, 0x408eaf][i % 5]!;
  m.part(water, 0x42774b, 0, 0.089, 0, width + 0.39, 0.178, depth + 0.38);
  m.part(water, 0x76ccbf, 0, 0.179, 0, width, 0.058, depth);
  m.part(water, hue, 0, 0.213, 0, width - 0.29, 0.044, depth - 0.24);
  for (let j = 0; j < 19; j++) {
    const a = -2.05 + (4.1 * j) / 18,
      x = Math.sin(a) * width * 0.493,
      z = -Math.cos(a) * depth * 0.49;
    const size = 0.24 + 0.115 * Math.sin(i - j * 2.76);
    m.part(crag, j % 2 ? 0x878576 : 0xb2ada1, x, 0.225, z, size * 1.65, size, size * 1.5);
    if ((j + i) % 3 !== 0) pine(m, x, 0.22, z - 0.039, 0.52 + Math.cos(1.9 * j + i) * 0.287);
  }
  for (let j = -3; j <= 3; j++)
    m.oval(0xb7f7e9, j * 0.385, 0.246, 0.18 + 0.33 * Math.sin(i + j * 2.64), 0.324, 0.018, 0.047);
  return m;
}

export function rows(kind: 'tea' | 'wasabi' | 'grape' | 'hill') {
  const m = new Model();
  const tea = kind === 'tea',
    wasabi = kind === 'wasabi';
  m.box(wasabi ? 0x32998d : 0x88603a, 0, 0.067, 0, 4.48, 0.134, 2.66);
  for (let j = -2; j <= 2; j++) {
    const z = j * 0.506,
      y = 0.161 + (2 - j) * (tea || kind === 'hill' ? 0.133 : 0);
    if (!wasabi) m.box(0x85683b, 0, y * 0.5, z, 4.45, y, 0.51);
    if (tea || wasabi) {
      m.box(wasabi ? 0x315f36 : 0x41712a, 0, y + 0.07, z, 4.21, 0.18, 0.34);
      for (let k = -6; k <= 6; k++)
        m.oval(
          (j + k) % 2 === 0 ? 0x81bc36 : 0x91c33f,
          k * 0.317,
          y + 0.182,
          z,
          0.49,
          wasabi ? 0.175 : 0.316,
          0.399,
        );
    } else if (j % 2 === 0) {
      for (const x of [-1.94, 0, 1.94]) m.post(0x81552e, x, y + 0.479, z, 0.068, 0.961);
      m.box(0xb88951, 0, y + 0.93, z, 4.22, 0.078, 0.118);
      for (let k = -4; k <= 4; k++) {
        m.oval(k % 2 ? 0x579132 : 0x77a831, k * 0.45, y + 1, z, 0.817, 0.365, 0.58);
        m.part(cedar, 0x573074, k * 0.45 + 0.083, y + 0.742, z + 0.121, 0.226, 0.324, 0.226).rotation.x =
          Math.PI;
      }
    }
  }
  return m;
}

export function lane(chestnut: boolean) {
  const m = new Model();
  m.box(0x639343, 0, 0.106, 0, 3.6, 0.212, 2.77);
  for (let i = 0; i < 7; i++)
    m.box(i % 2 ? 0xc79c66 : 0xe3b87d, 0, 0.206, 1.17 - i * 0.39, 1.18, 0.056, 0.377);
  for (const side of sides)
    for (let j = 0; j < 4; j++) {
      const x = side * (1 + 0.074 * Math.cos(j)),
        z = j * 0.68 - 1.07;
      if (!chestnut) pine(m, x, 0.2, z, 2.91 + 0.45 * Math.sin(side + j * 2.58));
      else {
        m.post(0x6c4627, x, 0.731, z, 0.19, 1.087);
        for (let n = 0; n < 3; n++)
          m.part(
            crag,
            n === 1 ? 0x85aa31 : 0x618f30,
            x + Math.sin(n * 2.1) * 0.326,
            1.4 + 0.23 * Math.cos(n * 2.1),
            z,
            0.942,
            0.922,
            0.93,
          );
        for (let n = 0; n < 3; n++)
          m.oval(
            0xbc602d,
            x - 0.472 * side,
            1.275 + 0.183 * Math.cos(n * 2.1),
            z + 0.168 * Math.sin(n * 2.1),
            0.161,
            0.17,
            0.168,
          );
      }
    }
  return m;
}

// The grassy rim around Mt Omuro is open to the sky. Its walking trail
// traces the ridge, with a chairlift on the near slope.
export function omuro() {
  const m = new Model();
  const edge = contour(0.512, 0.009, 1.023);
  m.part(band(contour(0, 0, 2.166), edge), 0x70a333, 0, 0, 0);
  m.part(band(edge, contour(0.508, 0.008, 0.936)), 0xe2c371, 0, 0, 0);
  m.part(
    band(contour(0.508, 0.008, 0.936), contour(0.374, 0, 0.479), contour(0.371, 0, 0)),
    0x50863b,
    0,
    0,
    0,
  );
  for (const s of sides) m.beam(0x585441, [s * 0.061, 0.204, 1.395], [s * 0.061, 1.691, 0.623], 0.029);
  for (let i = 0; i <= 3; i++) m.box(0xc84222, 0, 0.416 + i * 0.401, 1.291 - i * 0.209, 0.219, 0.118, 0.099);
  return m;
}
