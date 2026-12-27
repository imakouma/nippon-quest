import type { WestTown } from './craftWest';
import {
  at,
  blue,
  brass,
  cedar,
  circle,
  ink,
  leaf,
  linen,
  maple,
  oak,
  red,
  sides,
  type Pen,
} from './westShapes';

type Glaze = [
  body: number,
  foot: number,
  rim: number,
  ornament: number,
  shape: 'tea' | 'jar' | 'dish' | 'bottle' | 'glass',
  pattern: 'flower' | 'ticks' | 'bars' | 'fire' | 'rings' | 'bubbles',
];
const glazes = {
  wakayama: [0xb82228, ink, brass, brass, 'tea', 'rings'],
  yamaguchi: [0xf3c4a2, 0x9a512e, 0xffe4bd, 0xca7752, 'tea', 'fire'],
  okayama: [0xa0492d, 0x622e1f, 0x663024, 0xf28842, 'jar', 'fire'],
  ehime: [0xfff6dd, blue, blue, blue, 'tea', 'flower'],
  fukuoka: [0xe5b480, cedar, 0x6d3d2a, cedar, 'dish', 'ticks'],
  saga: [0xfff1db, blue, brass, red, 'bottle', 'flower'],
  nagasaki: [0xf9f3db, blue, blue, 0x267ca3, 'tea', 'bars'],
  oita: [0x70412d, ink, 0x927337, 0xecbd7a, 'jar', 'ticks'],
  kagoshima: [0xffedc5, oak, brass, 0x925228, 'bottle', 'rings'],
  okinawa: [0x169bc2, 0x126b93, 0x60e9de, 0xb9ffff, 'glass', 'bubbles'],
} satisfies Partial<Record<WestTown, Glaze>>;

function pottery(a: Pen, [clay, foot, rim, paint, shape, pattern]: Glaze) {
  const { cylinder, oval, box } = a;
  const neck = shape === 'bottle' || shape === 'jar',
    dish = shape === 'dish',
    glass = shape === 'glass';
  const h = dish ? 0.235 : neck ? 0.45 : glass ? 0.72 : 0.425;
  const r = dish ? 0.55 : glass ? 0.317 : neck ? 0.432 : 0.475;
  const rb = glass ? 0.293 : neck ? 0.359 : 0.28;
  cylinder(foot, 0, 0.06, 0, 0.238, 0.12);
  cylinder(clay, 0, 0.108 + h / 2, 0, rb, h, r);
  const top = 0.108 + h;
  const mouth = neck ? (shape === 'jar' ? 0.206 : 0.133) : r;
  const lip = top + (neck ? (shape === 'jar' ? 0.34 : 0.538) : 0);
  if (neck) {
    cylinder(clay, 0, top + 0.124, 0, r, 0.25, mouth);
    cylinder(clay, 0, (top + 0.25 + lip) / 2, 0, mouth, lip - top - 0.25);
  }
  cylinder(rim, 0, lip, 0, mouth + 0.016, 0.047);
  cylinder(neck ? ink : glass ? 0x1c79a0 : clay, 0, lip + 0.021, 0, mouth - 0.04, 0.012);
  if (!neck) cylinder(foot, 0, lip + 0.03, 0, mouth * 0.6, 0.009);
  if (pattern === 'rings') {
    cylinder(paint, 0, 0.108 + h * 0.62, 0, rb + (r - rb) * 0.62 + 0.015, 0.035);
    if (neck) cylinder(paint, 0, lip - 0.11, 0, mouth + 0.006, 0.033);
  } else if (pattern === 'ticks') {
    for (let k = 0; k < 2; k++)
      circle(22, (u, v, t) => {
        const radius = dish ? 0.373 + k * 0.102 : rb + (r - rb) * (0.33 + k * 0.41) + 0.011;
        box(
          paint,
          u * radius,
          dish ? lip + 0.034 : 0.108 + h * (0.33 + k * 0.41),
          v * radius,
          0.038,
          dish ? 0.015 : 0.115,
          dish ? 0.06 : 0.024,
          t,
          0.18,
        );
      });
  } else if (pattern === 'flower') {
    circle(6, (u, v, t) => {
      const rr = rb + (r - rb) * 0.62 + 0.013;
      oval(paint, u * rr, 0.108 + h * 0.62, v * rr, 0.146, 0.215, 0.068, t, -0.35);
      oval(
        shape === 'bottle' ? blue : paint,
        u * rr + 0.087 * v,
        0.108 + h * 0.5,
        v * rr - 0.087 * u,
        0.083,
        0.128,
        0.066,
        t,
        0.57,
      );
      oval(linen, u * rr * 1.068, 0.108 + h * 0.64, v * rr * 1.068, 0.058, 0.065, 0.058);
    });
    cylinder(blue, 0, lip - 0.058, 0, mouth + 0.005, 0.034);
  } else if (pattern === 'bars') {
    circle(14, (u, v, t) =>
      box(
        paint,
        (u * (rb + r)) / 2,
        0.108 + h * 0.5,
        (v * (rb + r)) / 2,
        0.053,
        h,
        0.026,
        t,
        0,
        Math.atan((r - rb) / h),
      ),
    );
  } else if (pattern === 'fire') {
    circle(9, (u, v, t) =>
      oval(
        paint,
        (u * (rb + r)) / 2,
        0.108 + h * 0.52,
        (v * (rb + r)) / 2,
        0.088,
        h * 0.86,
        0.076,
        t,
        0.29,
        Math.atan((r - rb) / h),
      ),
    );
  } else {
    circle(15, (u, v, t) => {
      const f = 0.19 + (Math.sin(t * 4) + 1) * 0.31;
      oval(paint, u * (rb + 0.026 * f), 0.108 + h * f, v * (rb + 0.026 * f), 0.065, 0.067, 0.066);
    });
    oval(linen, -0.164, 0.58, 0.257, 0.058, 0.318, 0.059);
  }
}
function paperLight({ box }: Pen) {
  box(cedar, 0, 0.06, 0, 0.84, 0.12, 0.62);
  box(0xffdc89, 0, 0.49, 0, 0.692, 0.82, 0.452);
  for (const i of sides) for (const j of sides) box(oak, i * 0.342, 0.5, j * 0.23, 0.055, 0.86, 0.055);
  for (let i = 1; i <= 3; i++) box(maple, 0, 0.118 + i * 0.187, 0, 0.725, 0.03, 0.49);
  box(cedar, 0, 0.93, 0, 0.79, 0.09, 0.58);
}
function stoneLantern({ box, cylinder, oval }: Pen) {
  const granite = 0x777f8c;
  box(granite, 0, 0.055, 0, 0.69, 0.11, 0.63);
  cylinder(0xa4acb1, 0, 0.265, 0, 0.21, 0.32, 0.144, 0, 0, 8);
  box(granite, 0, 0.457, 0, 0.644, 0.122, 0.592);
  box(0xffc63e, 0, 0.659, 0, 0.371, 0.31, 0.366);
  for (const s of sides)
    for (const t of sides) box(granite, 0.214 * s, 0.664, 0.211 * t, 0.096, 0.312, 0.096);
  box(granite, 0, 0.831, 0, 0.864, 0.084, 0.82);
  cylinder(0xa5acb1, 0, 0.957, 0, 0.546, 0.193, 0.138, 0, 0, 8);
  oval(granite, 0, 1.102, 0, 0.14, 0.18, 0.14);
}
function serpent({ oval, cylinder }: Pen) {
  for (let i = 0; i < 8; i++)
    cylinder(i % 2 ? red : linen, -0.08, 0.08 + i * 0.081, -0.115, 0.295, 0.096, 0.332);
  oval(red, 0, 0.774, 0.016, 0.812, 0.505, 0.644);
  oval(ink, 0, 0.686, 0.298, 0.647, 0.246, 0.238);
  oval(red, 0, 0.588, 0.319, 0.628, 0.084, 0.211);
  for (const s of sides) {
    cylinder(brass, 0.265 * s, 1, -0.014, 0.086, 0.317, 0.006, 0, -s * 0.395);
    oval(linen, 0.234 * s, 0.851, 0.286, 0.203, 0.164, 0.082, 0, s * 0.32);
    oval(ink, 0.235 * s, 0.847, 0.326, 0.068, 0.092, 0.041);
    cylinder(linen, 0.199 * s, 0.694, 0.4, 0.004, 0.137, 0.048);
  }
}
function brushSet({ box, cylinder, oval }: Pen) {
  box(cedar, 0, 0.061, 0, 1.024, 0.122, 0.429);
  for (const i of sides) box(oak, i * 0.44, 0.483, 0, 0.076, 0.885, 0.072);
  box(cedar, 0, 0.954, 0, 1.14, 0.078, 0.167);
  for (const k of [-1, 0, 1]) {
    const x = k * 0.262;
    cylinder(k === 0 ? red : maple, x, 0.745, 0.082, 0.047, 0.45);
    cylinder(brass, x, 0.515, 0.082, 0.06, 0.076);
    oval(linen, x, 0.373, 0.082, 0.139, 0.27, 0.139);
    cylinder(ink, x, 0.242, 0.082, 0.009, 0.143, 0.057);
  }
}
function weaving({ box, cylinder }: Pen, town: 'kumamoto' | 'tokushima') {
  const mat = town === 'kumamoto';
  box(cedar, 0, 0.05, 0, 1.072, 0.1, 0.624);
  for (const i of sides) box(oak, i * 0.437, 0.517, 0, 0.065, 0.915, 0.067);
  cylinder(maple, 0, 0.951, 0, 0.05, 1.104, 0.05, 0, Math.PI / 2);
  box(mat ? 0xc0b45f : blue, 0, 0.55, 0.042, 0.768, 0.84, 0.074);
  for (const i of sides) box(mat ? leaf : 0x1471a5, i * 0.321, 0.55, 0.084, 0.091, 0.848, 0.03);
  if (mat)
    for (let i = -5; i <= 5; i++)
      box(i % 2 ? 0x869741 : 0xf7df8c, i * 0.048, 0.55, 0.088, 0.025, 0.824, 0.014);
  else
    for (let j = 0; j < 3; j++)
      for (const i of [-1, 0, 1])
        box(linen, 0.156 * i, 0.337 + 0.207 * j, 0.09, 0.098, 0.098, 0.025, 0, Math.PI / 4);
}

export function artisan(a: Pen, town: WestTown) {
  const { box, cylinder, oval } = a;
  switch (town) {
    case 'osaka':
      box(cedar, 0, 0.059, 0, 1.113, 0.119, 0.472);
      for (const i of sides) box(oak, i * 0.326, 0.256, 0, 0.084, 0.37, 0.105);
      for (const j of [0, 1]) {
        const y = 0.21 + j * 0.206;
        box(ink, -0.385, y + 0.048, 0.093, 0.406, 0.096, 0.103);
        box(brass, -0.18, y + 0.048, 0.093, 0.064, 0.104, 0.11);
        box(0x92abbd, 0.159, y, 0.104, 0.621, 0.209, 0.067);
        box(0xe3f3ef, 0.16, y - 0.097, 0.105, 0.628, 0.047, 0.073);
        oval(0xa1b7c6, 0.47, y, 0.104, 0.175, 0.21, 0.067);
      }
      return;
    case 'nara':
      box(cedar, 0, 0.051, 0, 0.862, 0.102, 0.648);
      for (const i of sides) {
        box(ink, 0.173 * i, 0.481, 0, 0.291, 0.821, 0.175);
        for (const j of [-1, 1]) box(brass, 0.173 * i, 0.499 + 0.296 * j, 0.091, 0.26, 0.025, 0.017);
        box(brass, 0.173 * i, 0.504, 0.094, 0.144, 0.144, 0.021, 0, Math.PI / 4);
      }
      return;
    case 'tottori':
      box(cedar, 0, 0.051, 0, 0.988, 0.102, 0.642);
      box(linen, 0, 0.533, 0, 0.757, 0.864, 0.061);
      for (const s of sides) cylinder(maple, 0, 0.535 + 0.419 * s, 0, 0.055, 0.931, 0.055, 0, Math.PI / 2);
      oval(ink, 0, 0.555, 0.034, 0.127, 0.596, 0.041, 0, -0.42);
      box(red, 0.244, 0.274, 0.036, 0.109, 0.11, 0.016);
      return;
    case 'shimane':
      return serpent(a);
    case 'hiroshima':
      return brushSet(a);
    case 'kagawa':
      return stoneLantern(a);
    case 'kochi':
      return paperLight(a);
    case 'tokushima':
    case 'kumamoto':
      return weaving(a, town);
    case 'miyazaki':
      box(cedar, 0, 0.053, 0, 1.138, 0.105, 0.447);
      for (const s of sides) box(oak, 0.382 * s, 0.261, 0, 0.059, 0.356, 0.085);
      box(linen, 0, 0.371, 0.067, 1.17, 0.033, 0.035);
      for (let i = -5; i <= 5; i++) {
        const u = 0.105 * i;
        box(
          Math.abs(i) < 2 ? ink : maple,
          u,
          0.687 - 0.918 * u * u,
          0.082,
          0.153,
          0.065,
          0.062,
          0,
          Math.atan(-1.836 * u),
        );
      }
      return;
    case 'kagoshima':
      pottery(at(a, -0.262, 0, 0, 0.577), glazes.kagoshima);
      pottery(at(a, 0.278, 0, 0.02, 0.603), [ink, cedar, 0xb97c40, oak, 'jar', 'rings']);
      return;
    default:
      return pottery(a, glazes[town]);
  }
}
