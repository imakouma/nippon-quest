import { NQ } from '../palette';
import { body, boots, face, sides, sprout } from './aomoriParts';
import { model, type Model, type Vec, unit } from './geometry';
import { shape, surface, turnFrom } from './heroShape';

const { sin, cos, PI } = Math;

function halo(m: Model, y: number, r: number) {
  surface(
    m,
    NQ.gold,
    Array.from({ length: 9 }, (_, j) =>
      Array.from({ length: 32 }, (_, i): Vec => {
        const b = (j * PI) / 4,
          a = (i * PI) / 16,
          radius = r + 0.035 * cos(b);
        return [radius * sin(a), y + 0.035 * sin(b), radius * cos(a)];
      }),
    ),
  );
}

function gloss(m: Model, skin: (x: number, y: number) => number, x: number, y: number, color: string) {
  m.ell(color, x, y, skin(x, y), 0.042, 0.093, 0.027, -0.62, -0.65, -0.64);
}

function citrus(sudachi: boolean) {
  const m = model(),
    color = sudachi ? NQ.leaf : NQ.orange;
  boots(m, sudachi ? NQ.leaf : NQ.amber, 0.303, 0.826);
  const skin = body(m, color, [0, 0.914, 0], [0.788, 0.698, 0.739], 0.943);
  face(m, skin, 0.993, 0.313, 0.976);
  gloss(m, skin, -0.425, 1.344, sudachi ? NQ.lime : NQ.apricot);
  if (sudachi) {
    m.part(7);
    m.rod(NQ.brown, [0, 1.568, 0], [0.015, 1.789, 0], 0.065, 0.048);
    sprout(m, 0, 1.674, 0, 0.93);
    m.part(0);
    for (const s of sides) {
      m.part(13);
      m.ell(NQ.leaf, s * 0.782, 0.812, 0.088, 0.146, 0.097, 0.132, 0, 0, s * 0.362);
      m.part(0);
      for (const [x, y] of [
        [0.39, 0.57],
        [0.14, 1.351],
        [0.611, 0.99],
      ] as const)
        m.ell(NQ.sprout, s * x, y, skin(s * x, y), 0.024, 0.031, 0.022, 0, 0, 0, 8);
    }
  } else {
    m.part(7);
    for (let i = 0; i < 5; i++) {
      const a = i * PI * 0.4;
      m.ell(NQ.green, 0.087 * sin(a), 1.595, 0.087 * cos(a), 0.06, 0.041, 0.119, 0, a);
    }
    sprout(m, 0, 1.611, 0, -1.227);
    m.part(0);
  }
  return m;
}

function olive() {
  const m = model();
  boots(m, NQ.green, 0.226, 0.667);
  const skin = body(m, NQ.leaf, [0, 0.854, 0], [0.557, 0.713, 0.541]);
  face(m, skin, 0.937, 0.266, 0.8);
  gloss(m, skin, -0.295, 1.312, NQ.lime);
  m.part(7);
  m.rod(NQ.brown, [0, 1.496, 0], [0, 1.74, 0], 0.047);
  for (const s of sides) {
    const x = s < 0 ? -0.726 : 0.553,
      y = s < 0 ? 1.989 : 1.883;
    shape(
      m,
      NQ.forest,
      [
        [0, 1.622, 0, 0.012],
        [x * 0.44, 1.766, 0, 0.098, 0.044],
        [x * 0.82, y - 0.072, 0, 0.102, 0.044],
        [x, y, 0, 0.004],
      ],
      true,
    );
    m.rod(NQ.silver, [x * 0.139, 1.682, 0.035], [x * 0.866, y - 0.042, 0.04], 0.016, 0.009);
  }
  m.part(0);
  return m;
}

// Warp the fruit along latitude and carry the normals and face positions with it.
function strawberry() {
  const m = model();
  const cy = 0.917,
    h = 0.765,
    r = 0.843;
  body(m, NQ.red, [0, cy, 0], [r, h, r]);
  const verts = m.vertices;
  for (let i = 0; i < verts.length; i += 9) {
    const f = 1 + (0.333 * (verts[i + 1]! - cy)) / h;
    const nx = verts[i + 3]!,
      nz = verts[i + 5]!;
    const n = unit([
      nx / f,
      verts[i + 4]! - (0.333 * (nx * verts[i]! + nz * verts[i + 2]!)) / (h * f),
      nz / f,
    ]);
    verts[i]! *= f;
    verts[i + 2]! *= f;
    verts[i + 3] = n[0];
    verts[i + 4] = n[1];
    verts[i + 5] = n[2];
  }
  const radius = (t: number) => r * (1 + 0.333 * t) * Math.sqrt(Math.max(0, 1 - t * t));
  face(m, (x, y) => Math.sqrt(Math.max(0, radius((y - cy) / h) ** 2 - x * x)), 1.03, 0.303, 1.01);
  for (let j = -3; j <= 3; j++) {
    const t = 0.237 * j;
    for (let i = 0; i < 15; i++) {
      const a = ((i + 0.5 * (j % 2)) * 2 * PI) / 15;
      if (cos(a) > 0.61 && j >= -1 && j <= 1) continue;
      m.ell(
        NQ.yellow,
        radius(t) * sin(a),
        cy + h * t,
        radius(t) * cos(a),
        0.025,
        0.049,
        0.024,
        -Math.asin(t) + 0.238,
        a,
        0,
        8,
      );
    }
  }
  m.part(7);
  for (let j = 0; j < 7; j++) {
    const start = m.vertices.length;
    shape(
      m,
      j % 2 ? NQ.green : NQ.leaf,
      [
        [0, 1.666, 0, 0.06],
        [0.279, 1.672, 0, 0.132, 0.058],
        [0.514, 1.596, 0, 0.118, 0.045],
        [0.723, 1.462, 0, 0.008],
      ],
      true,
      12,
    );
    turnFrom(m, start, (j * 2 * PI) / 7);
  }
  m.rod(NQ.green, [0, 1.615, 0], [0.066, 1.889, 0], 0.068, 0.047);
  m.part(0);
  boots(m, NQ.red, 0.287, 0.838);
  return m;
}

function mango() {
  const m = model();
  const skin = body(m, NQ.red, [0, 0.731, 0], [0.672, 0.73, 0.61]);
  // Sun-ripened red shoulder, vermilion and gold at the base.
  for (let i = 0; i < m.vertices.length; i += 9) {
    const y = m.vertices[i + 1]!;
    const v = Math.min(1, Math.max(0, (0.627 - y) / 0.533));
    m.vertices[i + 6]! += v * 0.073;
    m.vertices[i + 7]! += v * 0.406;
    m.vertices[i + 8]! -= v * 0.119;
  }
  face(m, skin, 0.83, 0.299, 0.908);
  gloss(m, skin, -0.337, 1.195, NQ.apricot);
  m.part(7);
  m.rod(NQ.brown, [0, 1.37, 0], [0, 1.703, 0], 0.057);
  sprout(m, 0, 1.517, 0, 1.198);
  m.part(0);
  halo(m, 1.89, 0.417);
  return m;
}

function porcelain() {
  const m = model();
  const skin = body(m, NQ.white, [0, 0.838, 0], [0.875, 0.692, 0.875]);
  for (const [y, r, h, color] of [
    [0.092, 0.433, 0.092, NQ.paper],
    [0.183, 0.441, 0.035, NQ.blue],
    [1.443, 0.465, 0.109, NQ.white],
    [1.565, 0.532, 0.045, NQ.blue],
  ] as const)
    m.rod(color, [0, y - h, 0], [0, y + h, 0], r, r, 32);
  m.ell(NQ.white, 0, 1.603, 0, 0.503, 0.137, 0.503);
  m.ell(NQ.blue, 0, 1.739, 0, 0.102, 0.079, 0.102);
  halo(m, 1.941, 0.323);
  for (const y of [0.337, 1.307]) {
    m.rod(
      NQ.blue,
      [0, y - 0.04, 0],
      [0, y + 0.04, 0],
      skin(0, y - 0.04) + 0.012,
      skin(0, y + 0.04) + 0.012,
      36,
    );
    for (let i = 0; i < 24; i++) {
      const a = (i * PI) / 12,
        t = y + (y < 1 ? 0.093 : 0.092),
        r = skin(0, t);
      m.ell(NQ.blue, r * sin(a), t, r * cos(a), 0.024, 0.073, 0.024, y < 1 ? 0.78 : -0.93, a, 0, 8);
    }
  }
  for (const s of sides) {
    const start = m.vertices.length;
    for (let i = 0; i < 5; i++) {
      const a = i * PI * 0.4;
      m.ell(
        i % 2 ? NQ.sky : NQ.blue,
        0.085 * sin(a),
        0.939 + 0.085 * cos(a),
        0.86,
        0.043,
        0.069,
        0.024,
        0,
        0,
        -a,
        10,
      );
    }
    m.ell(NQ.navy, 0, 0.939, 0.875, 0.042, 0.045, 0.024);
    turnFrom(m, start, s * 0.85);
  }
  face(m, skin, 0.932, 0.323, 0.969);
  return m;
}

function blackPig() {
  const m = model();
  body(m, NQ.night, [0, 0.594, 0], [0.76, 0.543, 0.56], 0.812);
  const skin = body(m, NQ.night, [0, 1.277, 0.068], [0.64, 0.557, 0.568], 0.838);
  face(m, skin, 1.417, 0.313, 0.929);
  for (const s of sides) {
    shape(
      m,
      NQ.night,
      [
        [s * 0.34, 1.559, 0, 0.207, 0.169],
        [s * 0.419, 1.793, 0.058, 0.137, 0.104],
        [s * 0.57, 1.967, 0.053, 0.008],
      ],
      true,
    );
    m.ell(NQ.slate, s * 0.443, 1.793, 0.137, 0.079, 0.138, 0.039, 0, 0, -s * 0.521);
    m.part(11);
    m.ell(NQ.white, s * 0.417, 0.116, 0.045, 0.184, 0.124, 0.204);
    m.part(13);
    m.ell(NQ.night, s * 0.574, 0.714, 0.304, 0.192, 0.303, 0.196, 0, 0, -s * 0.44);
    m.part(0);
  }
  body(m, NQ.white, [0, 1.198, 0.645], [0.232, 0.163, 0.092], 0.695);
  for (const s of sides) m.ell(NQ.ink, s * 0.083, 1.201, 0.735, 0.031, 0.056, 0.015);
  m.part(17);
  m.ell(NQ.berry, 0.315, 0.614, 0.61, 0.264, 0.136, 0.134, 0, 0, 0.475);
  m.ell(NQ.cream, 0.539, 0.724, 0.615, 0.043, 0.069, 0.077, 0, 0, 0.475);
  m.ell(NQ.leaf, 0.448, 0.798, 0.62, 0.047, 0.088, 0.028, 0, 0, -0.42);
  m.part(14);
  for (const s of sides) m.ell(NQ.white, s * 0.545, 0.525, 0.506, 0.108, 0.089, 0.107);
  m.part(0);
  return m;
}

export function westCoast(id: string): Model | undefined {
  switch (id) {
    case 'fukuoka-strobaby':
      return strawberry();
    case 'saga-sometsubon':
      return porcelain();
    case 'miyazaki-mangocchi':
      return mango();
    case 'kagoshima-roppaku-boo':
      return blackPig();
    case 'kagawa-kororibu':
      return olive();
    case 'tokushima-sudachibi':
      return citrus(true);
    case 'ehime-komikan':
      return citrus(false);
    default:
      return undefined;
  }
}
