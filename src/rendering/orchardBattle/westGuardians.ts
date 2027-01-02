import { NQ as p } from '../palette';
import { body, sides } from './aomoriParts';
import { model, type Model, type Vec } from './geometry';
import { shape, turnFrom } from './heroShape';

// The six regional guardians share inset jewel eyes and enamelled, stepped bases.
function base(m: Model, rx: number, edge: string = p.blue) {
  shape(
    m,
    p.navy,
    [
      [0, 0, 0, rx, 0.42],
      [0, 0.064, 0, rx, 0.42],
      [0, 0.154, 0, rx * 0.879, 0.345],
      [0, 0.171, 0, rx * 0.775, 0.341],
      [0, 0.172, 0, 0.001],
    ],
    false,
    12,
  );
  m.ell(edge, 0, 0.071, 0, rx * 1.025, 0.022, 0.436, 0, 0, 0, 24);
}

function eyes(
  m: Model,
  gap: number,
  y: number,
  z: number,
  size: number,
  angry: boolean,
  iris: string = p.red,
) {
  for (const s of sides) {
    const x = gap * s;
    m.ell(p.navy, x, y, z, size * 1.16, size * 1.29, 0.045, 0, 0, s * 0.328);
    m.ell(p.white, x, y + 0.012, z + 0.038, size * 0.83, size, 0.025, 0, 0, s * 0.328);
    m.ell(iris, x - s * 0.016, y - size * 0.153, z + 0.06, size * 0.476, size * 0.717, 0.017);
    m.ell(p.white, x + size * 0.09, y + size * 0.21, z + 0.078, size * 0.15, size * 0.17, 0.009);
    if (angry)
      m.rod(
        p.navy,
        [x - s * size, y + size * 0.27, z + 0.082],
        [x + s * size, y + size * 1.19, z + 0.061],
        size * 0.32,
        size * 0.215,
      );
  }
}

function jewel(m: Model, x: number, y: number, z: number, r: number, color: string) {
  m.rod(p.ochre, [x, y, z - 0.04], [x, y, z], r, r, 8);
  m.rod(p.gold, [x, y, z], [x, y, z + 0.036], r, r * 0.83, 8);
  m.rod(color, [x, y, z + 0.038], [x, y, z + 0.076], r * 0.64, r * 0.25, 8);
}

// Four separate watercourses. Each has an ice-white ridge following its bends.
function streams(m: Model, reach: number) {
  for (const i of [-2, -1, 1, 2]) {
    const curve = Array.from({ length: 13 }, (_, j): Vec => {
      const t = j / 12;
      const wave = Math.sin(t * 6 + i * 1.92);
      return [i * reach + 0.095 * wave, 0.071 + 0.853 * t, 0.041 + 0.116 * Math.cos(t * 5 + i)];
    });
    shape(
      m,
      p.aqua,
      curve.map(([x, y, z], j) => [x, y, z, 0.071 + (j % 3) * 0.008]),
      true,
      10,
    );
    shape(
      m,
      p.ice,
      curve.map(([x, y, z]) => [x - 0.016, y, z + 0.065, 0.028]),
      true,
      7,
    );
    m.ell(p.ice, ...curve[0]!, 0.079, 0.071, 0.076);
  }
}

function mirror() {
  const m = model();
  base(m, 0.521);
  streams(m, 0.329);
  const y = 1.026;
  m.ell(p.ochre, 0, y, -0.032, 0.804, 0.892, 0.203, 0, 0, 0, 36);
  m.ell(p.gold, 0, y, 0.044, 0.811, 0.893, 0.19, 0, 0, 0, 36);
  m.ell(p.blue, 0, y, 0.145, 0.735, 0.814, 0.151, 0, 0, 0, 36);
  const glass = body(m, p.sky, [0, y, 0.188], [0.711, 0.79, 0.16]);
  // Inlay diagonal strokes directly in the curved glass so that a camera turn
  // keeps the reflections on the surface instead of floating in front of it.
  for (const offset of [-0.688, -0.414, 0.217, 0.345, 0.75]) {
    const width = offset === 0.345 ? 0.014 : 0.039;
    for (let j = 0; j < 36; j++) {
      const x = j / 25 - 0.72;
      const h = y + x + offset;
      if ((x / 0.711) ** 2 + ((h - y) / 0.79) ** 2 > 0.827) continue;
      const point = (u: number, v: number): Vec => [u, v, glass(u, v) + 0.005];
      m.face(
        p.ice,
        point(x, h - width),
        point(x + 0.042, h + 0.042 - width),
        point(x + 0.042, h + 0.042 + width),
        point(x, h + width),
      );
    }
  }
  for (const s of sides) {
    jewel(m, s * 0.759, y, 0.109, 0.073, p.ice);
    const h = y - s * 0.19;
    const x = s * 0.539;
    m.ell(p.violet, x, h, glass(x, h), 0.125, 0.146, 0.049, 0, s * 0.26, 0.49, 8);
    m.ell(p.red, x - s * 0.048, h - 0.035, glass(x, h) + 0.058, 0.069, 0.079, 0.035, 0, 0, 0.49, 8);
    m.rod(p.navy, [0, y - 0.151, 0.358], [s * 0.073, y - 0.069, 0.357], 0.015);
    m.rod(p.navy, [0, y - 0.151, 0.358], [s * 0.073, y - 0.209, 0.352], 0.015);
    m.rod(p.navy, [0, y - 0.365, 0.338], [s * 0.126, y - 0.355, 0.333], 0.024);
    m.rod(p.navy, [s * 0.126, y - 0.355, 0.333], [s * 0.204, y - 0.286, 0.332], 0.025, 0.013);
  }
  eyes(m, 0.308, 1.174, 0.329, 0.089, false, p.blue);
  return m;
}

function gable(m: Model, x: number, y: number, z: number, w: number) {
  shape(
    m,
    p.navy,
    [
      [x, y, z, w, w * 0.65],
      [x, y + w * 0.214, z, w * 0.881, w * 0.572],
      [x, y + w * 0.554, z, 0.01],
    ],
    false,
    8,
  );
  for (const s of sides) {
    m.rod(
      p.gold,
      [x, y + 0.555 * w, z + 0.045],
      [x + s * w * 0.861, y + 0.148 * w, z + 0.32 * w],
      0.036,
      0.029,
    );
    m.rod(p.ochre, [x + s * w * 0.861, y + 0.148 * w, z + 0.32 * w], [x + s * w, y + 0.04, z], 0.029);
  }
}

function dragon() {
  const m = model();
  base(m, 0.551);
  const spine: Vec[] = [
    [0.541, 0.158, -0.102],
    [0.194, 0.276, -0.094],
    [-0.262, 0.42, -0.08],
    [-0.364, 0.584, -0.041],
    [-0.339, 0.716, 0],
    [-0.101, 0.916, 0.069],
    [0.311, 1.101, 0.092],
    [0.526, 1.304, 0.088],
    [0.493, 1.426, 0.089],
    [0.301, 1.477, 0.122],
    [-0.194, 1.414, 0.192],
  ];
  shape(
    m,
    p.blue,
    spine.map(([x, y, z], i) => [x, y, z, Math.min(0.232, 0.069 + i * 0.061)]),
    true,
  );
  for (let i = 1; i < 9; i++) {
    const [x, y, z] = spine[i]!;
    m.ell(i % 2 ? p.aqua : p.ice, x, y, z + 0.195, 0.132, 0.048, 0.047, 0, 0, 0.747, 10);
  }
  streams(m, 0.397);
  body(m, p.navy, [-0.203, 1.408, 0.176], [0.477, 0.238, 0.244], 0.627);
  gable(m, -0.203, 1.559, 0.159, 0.611);
  for (const s of sides) {
    shape(
      m,
      p.gold,
      [
        [s * 0.361 - 0.203, 1.436, 0.123, 0.064],
        [s * 0.52 - 0.203, 1.551, 0.065, 0.051],
        [s * 0.602 - 0.203, 1.722, -0.075, 0.001],
      ],
      true,
    );
    m.rod(p.ice, [s * 0.253 - 0.203, 1.279, 0.391], [s * 0.222 - 0.203, 1.15, 0.417], 0.04, 0.002);
  }
  const start = m.vertices.length;
  eyes(m, 0.234, 1.431, 0.422, 0.084, true);
  turnFrom(m, start, 0, [-0.203, 0, 0]);
  body(m, p.navy, [0, 0.963, 0.331], [0.318, 0.153, 0.081], 0.3);
  for (const i of [-1, 0, 1]) {
    body(m, p.aqua, [i * 0.184, 0.973, 0.413], [0.061, 0.093, 0.023], 0.25);
    body(m, p.red, [i * 0.184, 0.916, 0.446], [0.063, 0.034, 0.02], 0.28);
  }
  return m;
}

function archive() {
  const m = model();
  base(m, 0.745);
  body(m, p.navy, [0, 0.917, 0], [0.79, 0.721, 0.323], 0.21);
  gable(m, 0, 1.566, 0, 0.61);
  body(m, p.navy, [0, 1.478, 0], [0.927, 0.167, 0.407], 0.273);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.286;
    body(m, p.paper, [x, 1.481, 0.4], [0.12, 0.094, 0.027], 0.22);
    body(m, p.gold, [x, 1.483, 0.431], [0.064, 0.023, 0.017], 0.24);
  }
  for (const s of sides) {
    // The outer frame encloses two doors with diagonal dark glass reflections.
    const start = m.vertices.length;
    const x = -s * 0.388;
    body(m, p.navy, [x, 0.793, 0], [0.394, 0.549, 0.063], 0.166);
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 3; j++) {
        const u = x + (i - 0.5) * 0.381,
          h = 0.447 + j * 0.343;
        body(m, p.paper, [u, h, 0.059], [0.165, 0.145, 0.026], 0.258);
        m.rod(p.indigo, [u - 0.142, h - 0.136, 0.091], [u + 0.142, h + 0.136, 0.091], 0.021);
      }
    turnFrom(m, start, 0, [s * 0.789, 0, 0.378]);
    for (let i = 0; i < 3; i++)
      m.rod(p.violet, [s * (0.093 + 0.209 * i), 0.294, 0.33], [s * (0.093 + 0.209 * i), 1.32, 0.33], 0.019);
  }
  eyes(m, 0.263, 1.114, 0.493, 0.106, false);
  for (const x of [-0.181, 0, 0.181]) {
    for (const s of sides) jewel(m, x, 0.696 + s * 0.093, 0.51, 0.088, p.ochre);
    m.rod(p.navy, [x, 0.633, 0.545], [x, 0.752, 0.545], 0.026);
  }
  return m;
}

function storyteller() {
  const m = model();
  base(m, 0.751);
  for (const s of sides) {
    m.rod(p.brown, [0.25 * s, 0.151, 0], [0.25 * s, 0.409, 0], 0.083);
    m.part(13);
    m.ell(p.navy, 0.747 * s, 0.668, 0, 0.138, 0.182, 0.144);
    m.ell(p.violet, 0.747 * s, 0.671, 0.134, 0.055, 0.093, 0.031);
    m.part(0);
  }
  body(m, p.navy, [0, 0.377, 0], [0.456, 0.119, 0.264], 0.575);
  for (const s of sides) body(m, p.violet, [0.258 * s, 0.392, 0.25], [0.143, 0.045, 0.025], 0.44);
  m.ell(p.navy, 0, 0.846, 0, 0.617, 0.324, 0.254, 0, 0, 0, 24);
  m.ell(p.gold, 0, 0.846, 0.071, 0.579, 0.304, 0.247, 0, 0, 0, 24);
  m.ell(p.navy, 0, 0.846, 0.141, 0.507, 0.251, 0.221, 0, 0, 0, 24);
  eyes(m, 0.211, 0.896, 0.335, 0.075, false);
  for (const s of sides) m.rod(p.gold, [0, 0.799, 0.374], [s * 0.087, 0.73, 0.356], 0.029);
  const seals = [p.blue, p.ochre, p.red, p.white, p.violet];
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.107;
    const start = m.vertices.length;
    body(m, p.navy, [0, 0, 0], [0.213, 0.164, 0.054], 0.306);
    body(m, p.paper, [0, 0, 0.046], [0.197, 0.143, 0.034], 0.26);
    body(m, p.navy, [0, 0, 0.085], [0.147, 0.093, 0.023], 0.235);
    body(m, seals[i]!, [0, 0, 0.107], [0.094, 0.046, 0.015], 0.296);
    m.ell(p.gold, 0, 0, 0.125, 0.026, 0.047, 0.013);
    const v = m.vertices;
    for (let j = start; j < v.length; j += 9)
      for (const k of [j, j + 3]) {
        const x = v[k]!,
          y = v[k + 1]!;
        v[k] = x * Math.cos(a) - y * Math.sin(a);
        v[k + 1] = x * Math.sin(a) + y * Math.cos(a);
      }
    turnFrom(m, start, (2 - i) * 0.116, [(i - 2) * 0.306, i % 2 ? 1.363 : 1.741, i % 2 ? 0.029 : -0.081]);
  }
  return m;
}

function scales() {
  const m = model();
  base(m, 0.536, p.silver);
  shape(
    m,
    p.navy,
    [
      [0, 0.14, 0, 0.262],
      [0, 0.316, 0, 0.109],
      [0, 0.859, 0, 0.081],
      [0, 1.03, 0, 0.163],
      [0, 1.815, 0, 0.066],
    ],
    false,
    10,
  );
  jewel(m, 0, 0.842, 0.139, 0.151, p.violet);
  m.ell(p.silver, 0, 1.217, 0, 0.381, 0.232, 0.236);
  m.ell(p.navy, 0, 1.217, 0.074, 0.337, 0.207, 0.215);
  eyes(m, 0.127, 1.224, 0.264, 0.064, false, p.gold);
  jewel(m, 0, 1.807, 0.061, 0.115, p.gold);
  // Four bowls at staggered depths and heights keep both beams legible at an angle.
  for (const b of sides) {
    const w = b === 1 ? 0.58 : 0.817;
    const y = b === 1 ? 1.46 : 1.629;
    const z = b * 0.158;
    const tilt = -0.068 * b;
    for (const s of sides) {
      const x = s * w,
        h = y + s * tilt;
      m.rod(p.navy, [0, y, z], [x, h, z], 0.049, 0.039, 8);
      m.rod(p.gold, [0, y + 0.029, z + 0.031], [x, h + 0.029, z + 0.031], 0.022);
      jewel(m, x, h, z + 0.029, 0.051, p.gold);
      const pan = h - (b === 1 ? 0.556 : 0.341);
      for (const l of sides) m.rod(p.navy, [x, h, z], [x + l * 0.163, pan, z], 0.012);
      m.rod(p.navy, [x, h, z], [x, pan, z + 0.162], 0.012);
      m.rod(p.ochre, [x, pan - 0.11, z], [x, pan, z], 0.057, 0.18, 16);
      m.rod(p.gold, [x, pan - 0.077, z], [x, pan, z], 0.113, 0.184, 16);
      m.rod(p.navy, [x, pan, z], [x, pan + 0.043, z], 0.192, 0.193, 16);
      m.ell(p.gold, x, pan + 0.043, z, 0.159, 0.014, 0.159);
    }
  }
  return m;
}

function king() {
  const m = model();
  base(m, 0.704, p.silver);
  m.rod(p.navy, [0, 0.142, 0], [0, 0.535, 0], 0.175, 0.083);
  const tier = (x: number, y: number, w: number, h: number) => {
    m.ell(p.navy, x, y, 0, w, h, w * 0.616, 0, 0, 0, 24);
    m.ell(p.violet, x, y, 0.06, w * 0.902, h * 0.849, w * 0.611, 0, 0, 0, 24);
  };
  tier(0, 0.535, 0.392, 0.286);
  jewel(m, 0, 0.538, 0.297, 0.19, p.ochre);
  m.ell(p.navy, 0, 0.549, 0.377, 0.051, 0.059, 0.015);
  m.rod(p.navy, [0, 0.545, 0.381], [0, 0.438, 0.381], 0.021, 0.042, 6);
  tier(0, 0.957, 0.438, 0.259);
  body(m, p.silver, [0, 0.963, 0.32], [0.269, 0.121, 0.039], 0.649);
  body(m, p.blue, [0, 0.963, 0.359], [0.215, 0.084, 0.035], 0.585);
  for (const s of sides) {
    m.ell(p.white, s * 0.111, 0.965, 0.396, 0.04, 0.042, 0.017);
    const x = s * 0.732,
      h = 0.927;
    m.part(13);
    tier(x, h, 0.241, 0.216);
    jewel(m, x, h, 0.204, 0.134, p.gold);
    m.part(0);
  }
  tier(0, 1.397, 0.557, 0.293);
  eyes(m, 0.246, 1.418, 0.368, 0.084, false);
  for (const s of sides) m.rod(p.gold, [0, 1.353, 0.417], [s * 0.104, 1.274, 0.387], 0.028);
  m.rod(p.ochre, [0, 1.599, 0], [0, 1.678, 0], 0.362, 0.397, 18);
  m.rod(p.gold, [0, 1.669, 0], [0, 1.727, 0], 0.403, 0.411, 18);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    const x = Math.sin(a),
      z = Math.cos(a);
    m.rod(p.gold, [x * 0.309, 1.697, z * 0.309], [x * 0.436, 1.876, z * 0.436], 0.111, 0.015, 6);
    m.ell(p.cream, x * 0.436, 1.879, z * 0.436, 0.035, 0.035, 0.035, 0, 0, 0, 8);
  }
  return m;
}

export function westGuardians(id: string): Model | undefined {
  switch (id) {
    case 'hokuriku-islandboss-kagamiutsushi':
      return mirror();
    case 'tokai-islandboss-nagaretae':
      return dragon();
    case 'kinki-islandboss-rokkagi-no-ori':
      return archive();
    case 'chugoku-islandboss-itsutsu-no-kataribe':
      return storyteller();
    case 'shikoku-islandboss-yotsu-no-tenbin':
      return scales();
    case 'kyushu-okinawa-islandboss-chishikigui':
      return king();
    default:
      return undefined;
  }
}
