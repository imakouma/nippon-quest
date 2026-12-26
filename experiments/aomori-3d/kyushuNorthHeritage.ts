import { CylinderGeometry } from 'three';
import { Model, ivory, slate, sides } from './model';
import { roof } from './keijiTemples';
import { gate } from './fujiTemples';

const wood = 0x835235,
  bark = 0x563425,
  straw = 0xd0a563,
  gold = 0xf8bf46;
const mound = new CylinderGeometry(0.29, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);

export function yoshinogari(kind: 'watch' | 'pit' | 'barn') {
  const m = new Model(),
    watch = kind === 'watch',
    pit = kind === 'pit';
  const w = watch ? 2.586 : 2.96,
    d = watch ? 1.852 : 2.386;
  const floor = watch ? 2.757 : pit ? 0.096 : 0.895;
  m.oval(0x9b9f54, 0, 0.031, 0, 4.046, 0.187, 3.39);
  for (const s of sides) {
    for (const t of sides) {
      const x = s * w * 0.409,
        z = t * d * 0.411;
      const post = m.post(bark, x, floor * 0.5 + 0.532, z, 0.143, floor + 1.064);
      if (watch) post.name = 'watchPost';
      if (!pit) {
        m.post(wood, x, floor - 0.217, z, 0.487, 0.096);
        m.beam(wood, [x, 0.146, z], [-x, floor - 0.16, z], 0.087);
      }
      m.beam(
        wood,
        [s * w * 0.321, floor + (pit ? 0.319 : 0.932), t * d * 0.532],
        [s * w * 0.321, floor + (pit ? 1.758 : 2.287), -t * d * 0.204],
        0.084,
      );
    }
    if (!pit) {
      m.box(wood, 0, floor - 0.018, s * d * 0.386, w + 0.344, 0.211, 0.138);
      m.box(bark, 0, floor + 0.521, s * d * 0.47, w, 0.097, 0.084);
    }
  }
  m.box(wood, 0, floor + 0.063, 0, w, 0.133, d);
  if (!watch) {
    m.box(0xb37a47, 0, floor + 0.584, 0, w * 0.872, 1.028, d * 0.89);
    for (let i = -7; i <= 7; i++) m.box(wood, i * 0.17, floor + 0.584, d * 0.451, 0.032, 1.036, 0.031);
    m.box(0x50321d, 0, floor + 0.525, d * 0.457, 0.593, 0.848, 0.055);
  } else {
    for (let i = -6; i <= 6; i++)
      for (const s of sides) m.post(wood, i * 0.203, floor + 0.294, s * d * 0.474, 0.038, 0.464);
  }
  const start = floor + (pit ? 0.109 : 1.039);
  m.part(mound, 0x916133, 0, start + 0.398, 0, w + 0.616, 0.828, d + 0.596);
  m.part(mound, straw, 0, start + 0.557, 0, w + 0.591, 0.835, d + 0.612);
  m.box(wood, 0, start + 1.017, 0, w * 0.72, 0.142, 0.252);
  if (pit) {
    m.box(bark, 0, 0.394, d * 0.59, 0.697, 0.728, 0.667);
    m.box(0x35281e, 0, 0.365, d * 0.739, 0.45, 0.638, 0.037);
    m.box(straw, 0, 0.719, d * 0.569, 1.005, 0.197, 0.95).rotation.x = 0.26;
  } else {
    const near = d * 0.76,
      far = d * 0.49;
    for (const s of sides) m.beam(bark, [s * 0.239, 0.076, near], [s * 0.239, floor + 0.113, far], 0.071);
    const n = watch ? 10 : 4;
    for (let i = 1; i < n; i++)
      m.box(straw, 0, 0.094 + (floor * i) / n, near + ((far - near) * i) / n, 0.518, 0.074, 0.14);
  }
  return m;
}

export function dazaifu() {
  const m = new Model();
  const red = 0xb9331c,
    teal = 0x3b776b;
  m.box(0x9b9681, 0, 0.097, 0, 5.211, 0.194, 2.365);
  for (const s of sides) {
    for (const t of sides) {
      for (const wx of [0.711, 1.947]) {
        m.post(red, s * wx, 1.064, t * 0.88, 0.187, 1.781);
        m.post(0x55413b, s * wx, 0.241, t * 0.88, 0.209, 0.127);
        m.box(red, s * wx, 1.825, t * 0.881, 0.423, 0.22, 0.39);
      }
    }
    m.box(0xd9a365, s * 1.332, 0.948, 0, 1.085, 1.243, 1.522);
    for (let j = -3; j <= 3; j++) m.box(bark, s * 1.332 + j * 0.132, 1.024, 0.786, 0.071, 1.211, 0.097);
    m.box(red, s * 1.324, 1.619, 0.889, 1.58, 0.152, 0.146);
    roof(m, s * 1.518, 1.864, 0, 2.215, 2.437, 0.641, teal);
  }
  m.box(red, 0, 1.948, 0, 4.442, 0.203, 1.955);
  m.box(ivory, 0, 2.459, 0, 3.854, 0.898, 1.432);
  for (let i = -4; i <= 4; i++) m.box(red, i * 0.46, 2.467, 0.717, 0.083, 0.933, 0.124);
  m.box(red, 0, 2.155, 0.941, 4.232, 0.089, 0.101);
  m.box(red, 0, 2.899, 0, 4.69, 0.195, 2.142);
  roof(m, 0, 2.971, 0, 5.571, 2.981, 1.077, teal);
  m.box(0x26463f, 0, 2.478, 0.851, 0.52, 0.697, 0.081);
  for (let i = 0; i < 5; i++) {
    const angle = (2 * i * Math.PI) / 5;
    m.oval(gold, 0.133 * Math.sin(angle), 2.477 + 0.133 * Math.cos(angle), 0.912, 0.159, 0.159, 0.055).name =
      'plum';
  }
  return m;
}

export function kumamotoKeep(kind: 'main' | 'uto' | 'iida') {
  const m = new Model();
  const dark = 0x302d30,
    tile = 0x414751;
  const tower = (x: number, z: number, w: number, h: number, floors: number) => {
    const wing = new Model();
    wing.name = 'keep';
    wing.position.set(x, 0, z);
    m.add(wing);
    for (let i = 0; i < 6; i++) {
      const width = w + 0.173 * (5 - i) ** 1.25;
      wing.box(i % 2 ? 0x71685b : 0x817867, 0, (h * (i + 0.5)) / 6, 0, width, h / 6, width * 0.807);
      for (let j = -3; j <= 3; j++)
        wing.box(
          0x564d41,
          ((j + 0.25 * (i % 2)) * width) / 7,
          (h * (i + 0.5)) / 6,
          width * 0.404,
          0.019,
          h / 6,
          0.019,
        );
    }
    for (let i = 0; i < floors; i++) {
      const width = w - i * 0.458,
        d = width * 0.807,
        y = h + i * 1.059;
      wing.box(ivory, 0, y + 0.479, 0, width, 0.968, d);
      wing.box(dark, 0, y + 0.264, 0, width + 0.022, 0.528, d + 0.024);
      for (const side of sides) {
        for (let j = -2; j <= 2; j++) {
          wing.box(dark, j * width * 0.177, y + 0.698, side * d * 0.501, 0.169, 0.264, 0.038);
          wing.box(dark, side * width * 0.501, y + 0.698, j * d * 0.166, 0.038, 0.264, 0.167);
        }
        for (const t of sides)
          wing.box(dark, side * width * 0.45, y + 0.571, t * d * 0.448, 0.259, 0.329, 0.251);
      }
      roof(wing, 0, y + 0.908, 0, width + 0.769, d + 0.665, i === floors - 1 ? 0.798 : 0.626, tile);
      for (const s of sides) {
        if (i === floors - 1) {
          wing.beam(gold, [s * width * 0.296, y + 1.657, 0], [s * width * 0.35, y + 1.918, 0], 0.096);
          wing.oval(gold, s * width * 0.302, y + 1.718, 0, 0.21, 0.112, 0.131);
        } else {
          const depth = d * 0.513;
          for (const t of sides) {
            wing.beam(
              tile,
              [s * 0.741, y + 0.994, t * (depth + 0.272)],
              [0, y + 1.503, t * (depth + 0.272)],
              0.122,
              0.18,
            );
            wing.beam(
              ivory,
              [s * 0.498, y + 0.988, t * (depth + 0.255)],
              [0, y + 1.367, t * (depth + 0.255)],
              0.162,
              0.15,
            );
          }
        }
      }
    }
  };
  if (kind === 'main') {
    tower(-1.011, 0.135, 3.478, 1.193, 3);
    tower(1.863, -1.213, 2.072, 0.839, 2);
  } else tower(0, 0, 2.73, kind === 'iida' ? 2.147 : 1.414, 3);
  return m;
}

export function steps(gateway: boolean) {
  const m = new Model();
  for (let i = 0; i < 12; i++) {
    m.box(i % 2 ? 0x948575 : 0xaa9f8c, 0, 0.066 * (i + 1), 1.981 - i * 0.345, 2.256, 0.132 * (i + 1), 0.354);
    for (const s of sides) m.box(0x7a7e71, s * 1.142, 0.14 * (i + 1), 1.981 - i * 0.345, 0.162, 0.269, 0.349);
  }
  if (gateway) {
    const g = gate('zuishin');
    g.scale.setScalar(0.643);
    g.position.set(0, 1.542, -1.713);
    m.add(g);
  }
  return m;
}

export function takegawara() {
  const m = new Model();
  m.box(0x9c8a73, 0, 0.136, 0, 5.307, 0.272, 2.496);
  m.box(0xdbc397, 0, 1.12, 0, 4.971, 1.788, 2.15);
  for (let i = -8; i <= 8; i++) m.box(wood, i * 0.285, 1.102, 1.102, 0.076, 1.752, 0.074);
  for (const y of [0.293, 1.316, 1.932]) m.box(bark, 0, y, 1.154, 5.062, 0.157, 0.105);
  roof(m, 0, 1.975, 0, 5.773, 2.84, 1.132, slate);
  for (const s of sides) m.post(bark, s * 0.823, 0.901, 1.651, 0.161, 1.55);
  m.box(0x243e66, 0, 1.298, 1.501, 1.582, 0.586, 0.079);
  m.box(bark, 0, 0.778, 1.229, 1.252, 1.213, 0.255);
  for (let i = -8; i <= 8; i++) {
    const y = 1.714 + 0.501 * Math.exp(-0.14 * i * i) + 0.135 * (i / 8) ** 4;
    m.box(slate, i * 0.147, y, 1.329, 0.154, 0.171, 1.437).rotation.x = 0.192;
    m.box(0xdaba79, i * 0.147, y - 0.155, 2.006, 0.154, 0.124, 0.099);
  }
  return m;
}
