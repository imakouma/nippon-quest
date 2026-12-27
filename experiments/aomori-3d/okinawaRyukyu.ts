import { CylinderGeometry, DodecahedronGeometry } from 'three';
import { ivory, Model, sides } from './model';
import { roof } from './keijiTemples';

const red = 0xbf4127,
  wood = 0x65341e,
  clay = 0xcd6440,
  gold = 0xfccd5e;
const hip = new CylinderGeometry(0.173, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);
const stone = new DodecahedronGeometry(0.5);
const limestone = [0xc0af90, 0xd1c3a5, 0xa89d86, 0x9e907a];

export function shureimon() {
  const m = new Model();
  for (const s of sides) {
    for (const x of [0.906, 1.953]) {
      m.box(0xc0a780, x * s, 0.116, 0, 0.445, 0.232, 0.52);
      m.post(red, x * s, 1.177, 0, 0.232, 2.118);
      for (const y of [0.238, 1.882, 2.152]) m.post(0x713623, x * s, y, 0, 0.292, 0.089);
      m.box(red, x * s, 2.298, 0, 0.558, 0.263, 1.288);
      for (const z of sides) m.beam(red, [s * x, 1.798, 0.047 * z], [s * x, 2.226, 0.592 * z], 0.116);
    }
    m.box(red, 1.437 * s, 1.859, 0, 1.022, 0.295, 0.184);
    m.box(red, 1.218 * s, 2.897, 0, 0.177, 0.667, 0.716);
    m.beam(ivory, [s * 1.25, 3.232, 0.56], [s * 1.637, 3.31, 0.54], 0.075);
  }
  m.box(red, 0, 2.121, 0, 4.68, 0.28, 0.432);
  roof(m, 0, 2.37, 0, 5.216, 1.87, 0.551, clay);
  m.box(red, 0, 3.104, 0, 3.228, 0.213, 1.096);
  m.box(0x263535, 0, 2.905, 0.578, 1.704, 0.461, 0.085).name = 'plaque';
  for (let i = 0; i < 4; i++) m.box(gold, (i - 1.5) * 0.361, 2.902, 0.634, 0.199, 0.25, 0.03);
  roof(m, 0, 3.249, 0, 4.187, 1.799, 0.514, red);
  return m;
}

export function stoneGate(kind: 'kankai' | 'sonohyan' | 'zakimi' | 'heirou') {
  const m = new Model(),
    arched = kind === 'kankai' || kind === 'zakimi';
  const radius = 0.77,
    y = 1.049;
  for (const s of sides) {
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) {
        const x = s * (1.056 + j * 0.575);
        m.box(limestone[(j * 3 + i) % 4]!, x, (i + 0.5) * 0.394, -j * 0.091, 0.562, 0.383, 1.881 - i * 0.076);
      }
    if (kind === 'kankai') {
      m.box(0x8d806e, s * 1.599, 0.296, 1.113, 0.619, 0.592, 0.562);
      m.part(stone, 0x985e3e, s * 1.599, 0.889, 1.1, 0.514, 0.62, 0.437);
      m.oval(0xc38757, s * 1.599, 1.268, 1.134, 0.461, 0.459, 0.437);
    }
  }
  if (arched) {
    for (let i = 0; i < 13; i++) {
      const a = ((i + 0.5) * Math.PI) / 13;
      const arch = m.box(0xc3b495, radius * Math.cos(a), y + radius * Math.sin(a), 0, 0.319, 0.472, 1.646);
      arch.rotation.z = a - Math.PI / 2;
      arch.name = 'arch';
      const x = (i - 6) * 0.124;
      const bottom = y + Math.sqrt(radius * radius - x * x);
      m.box(0xa89b83, x, (2.36 + bottom) * 0.5, -0.048, 0.127, 2.36 - bottom, 1.412);
    }
  } else {
    m.box(0xb2a58b, 0, 1.899, 0, 1.604, 0.887, 1.533);
    if (kind === 'sonohyan') {
      m.box(wood, 0, 0.776, 0, 1.552, 1.549, 0.265);
      for (let i = -3; i <= 3; i++) m.box(0x876448, i * 0.208, 0.779, 0.141, 0.032, 1.526, 0.043);
      roof(m, 0, 2.324, 0, 5.45, 2.259, 0.667, 0xa09781);
    }
  }
  if (kind === 'kankai') {
    m.box(red, 0, 2.87, 0, 2.994, 1.044, 1.245);
    for (let i = -2; i <= 2; i++) {
      m.box(wood, i * 0.539, 2.891, 0.642, 0.416, 0.608, 0.072);
      m.box(0xdb7e45, i * 0.539, 2.891, 0.692, 0.063, 0.592, 0.036);
    }
    roof(m, 0, 3.335, 0, 3.796, 1.944, 0.663, clay);
  }
  return m;
}

export function gusuku(terraces: number) {
  const m = new Model();
  for (let step = 0; step < terraces; step++) {
    const base = step * 0.575,
      z0 = (terraces - 1) * 0.389 - step * 0.873;
    const n = 6 - step;
    for (let i = -n; i <= n; i++) {
      const x = i * 0.429,
        z = z0 + Math.sin(i * 0.546 + step) * 0.276;
      for (let j = 0; j < 3; j++)
        m.box(
          limestone[(i + 7 + j + step) % 4]!,
          x,
          base + (j + 0.5) * 0.224,
          z - j * 0.042,
          0.437,
          0.217,
          1.07,
        ).rotation.y = -0.291 * Math.cos(i * 0.546 + step);
      m.box(0x80a74a, x, base + 0.688, z - 0.195, 0.498, 0.058, 0.666);
      if (step > 0) m.box(0xa09479, x, base * 0.5, z, 0.456, base, 1.038);
    }
  }
  return m;
}

function house(m: Model, x: number, z: number, w: number, depth: number, h: number) {
  m.box(wood, x, h * 0.5, z, w, h, depth);
  m.box(0xebc890, x, h * 0.475, z + depth * 0.5, w * 0.921, h * 0.764, 0.066);
  for (let i = 0; i < 6; i++) {
    const px = x + (i - 2.5) * w * 0.161;
    m.box(
      i === 2 || i === 3 ? 0x392724 : 0x714228,
      px,
      h * 0.453,
      z + depth * 0.5,
      w * 0.142,
      h * 0.685,
      0.111,
    );
  }
  m.part(hip, clay, x, h + 0.304, z, w + 0.497, 0.648, depth + 0.537);
  m.box(ivory, x, h + 0.657, z, w * 0.403, 0.092, 0.127).name = 'red-ridge';
  for (const s of sides) {
    m.box(0xa23c23, x, h, z + s * (depth * 0.5 + 0.232), w + 0.497, 0.082, 0.148);
    for (const t of sides) {
      m.beam(
        0xf3d1aa,
        [x + w * 0.171 * s, h + 0.636, z + t * (depth * 0.114)],
        [x + s * (w * 0.5 + 0.249), h + 0.041, z + t * (depth * 0.5 + 0.251)],
        0.076,
      );
      m.post(wood, x + s * (w * 0.5 - 0.062), h * 0.5, z + t * (depth * 0.5 + 0.116), 0.094, h);
    }
  }
}

export function villas(kind: 'single' | 'village' | 'lane' | 'shrine' | 'tomb') {
  const m = new Model();
  if (kind === 'lane') {
    for (let j = 0; j < 12; j++) {
      const y = (12 - j) * 0.075,
        z = (j - 6) * 0.388;
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.423 + 0.197 * Math.sin(j * 0.6);
        m.box(limestone[(i + j + 6) % 4]!, x, y * 0.5, z, 0.415, y, 0.378).name = 'paving';
      }
      for (const s of sides) {
        m.box(0x817c60, s * 1.277 + 0.197 * Math.sin(j * 0.6), y * 0.5 + 0.294, z, 0.399, y + 0.588, 0.379);
        if (j % 3 === 0) m.oval(0x568e37, s * 1.43, y + 0.667, z, 0.84, 0.46, 0.972);
      }
    }
    house(m, -1.959, -1.113, 1.532, 1.677, 1.372);
    house(m, 2.019, 0.312, 1.342, 1.516, 1.126);
    return m;
  }
  if (kind === 'tomb') {
    for (let i = -1; i <= 1; i++) {
      const x = i * 1.624;
      m.box(0xbaae96, x, 0.658, 0, 1.611, 1.316, 1.366);
      m.box(0x574e41, x, 0.467, 0.69, 0.599, 0.926, 0.056);
      roof(m, x, 1.297, 0, 1.775, 1.724, 0.463, 0x8d8472);
    }
    m.box(0xc8ba99, 0, 0.127, 0.91, 5.832, 0.254, 1.178);
    return m;
  }
  const village = kind === 'village';
  m.box(0xc9b796, 0, 0.061, 0, 5.35, 0.122, 3.071);
  if (village) {
    house(m, -1.55, -0.481, 1.704, 1.358, 1.126);
    house(m, 0.277, -0.722, 1.711, 1.026, 0.896);
    house(m, 1.652, 0.456, 1.377, 1.224, 1.071);
    house(m, -0.766, 0.747, 1.73, 0.825, 0.793);
  } else {
    house(m, 0.147, -0.388, 3.487, 1.729, 1.522);
    if (kind === 'shrine') {
      roof(m, 0.147, 1.084, 0.953, 1.933, 1.622, 0.528, clay);
      for (const s of sides) m.post(red, 0.147 + s * 0.776, 0.587, 1.376, 0.162, 1.128);
    } else house(m, -1.596, 0.752, 1.279, 0.943, 0.801);
  }
  for (const s of sides)
    for (let i = 0; i < 6; i++) {
      m.box(limestone[i % 4]!, s * (0.756 + 0.339 * i), 0.297, 1.481, 0.331, 0.539, 0.251);
      if (i % 3 === 2) m.oval(0x588549, s * (0.756 + 0.339 * i), 0.595, 1.478, 0.625, 0.461, 0.447);
    }
  return m;
}
