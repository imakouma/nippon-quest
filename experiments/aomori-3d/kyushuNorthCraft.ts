import { ConeGeometry, TorusGeometry } from 'three';
import { Model, glass, ivory, sides, slate } from './model';
import { museumWing } from './tokaiCity';
import { mill } from './kantoNorthCity';

const brick = 0xab573d,
  ink = 0x2f4854,
  porcelainBlue = 0x2f5497;
const pulley = new TorusGeometry(0.292, 0.046, 6, 18);

export function coal(chimneys: boolean) {
  const m = new Model(),
    base = mill(false);
  base.scale.setScalar(0.51);
  base.position.set(-0.82, 0, -0.125);
  m.add(base);
  if (chimneys) {
    for (const s of sides) {
      const x = 0.796 + s * 0.56;
      m.post(brick, x, 1.656, 0.295, 0.441, 3.312);
      for (let i = 0; i <= 5; i++) m.post(ink, x, 0.313 + i * 0.553, 0.295, 0.453, 0.056);
      m.post(ink, x, 3.317, 0.295, 0.328, 0.03);
    }
  } else {
    for (const s of sides) {
      for (const t of sides) {
        m.beam(ink, [1.014 + t * 0.513, 0, s * 0.502], [1.014 + t * 0.37, 2.847, s * 0.37], 0.074);
        m.beam(ink, [-0.245, 0, s * 0.473], [0.71, 2.847, s * 0.37], 0.097);
        for (let i = 0; i < 4; i++)
          m.beam(
            ink,
            [1.014 + t * (0.513 - 0.037 * i), 0.71 * i, s * (0.502 - 0.033 * i)],
            [1.014 - t * (0.476 - 0.037 * i), 0.71 * (i + 1), s * (0.469 - 0.033 * i)],
            0.045,
          );
      }
      m.part(pulley, brick, 1.031, 2.897, s * 0.309);
      for (let i = 0; i < 4; i++)
        m.box(ink, 1.031, 2.897, s * 0.309, 0.032, 0.612, 0.028).rotation.z = (i * Math.PI) / 4;
    }
    m.box(ink, 1.015, 2.583, 0, 1.021, 0.105, 0.973);
  }
  return m;
}

export function balloon() {
  const m = new Model(),
    hall = museumWing('mie');
  hall.position.set(-0.722, 0, -0.347);
  hall.scale.setScalar(0.612);
  m.add(hall);
  const x = 1.292,
    z = 0.516;
  m.box(0x96623a, x, 0.455, z, 0.529, 0.426, 0.527);
  for (const s of sides)
    for (const t of sides)
      m.beam(ink, [x + 0.219 * s, 0.613, z + t * 0.214], [x + 0.329 * s, 1.183, z + t * 0.328], 0.026);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    m.oval(
      [0xe6522c, 0xffc446, 0xfff4dc, 0x408e98][i % 4]!,
      x + Math.sin(a) * 0.48,
      2.096,
      z + Math.cos(a) * 0.48,
      0.819,
      2.171,
      0.819,
    );
  }
  m.post(0x9d4522, x, 1.108, z, 0.803, 0.211);
  return m;
}

export function porcelain(dog: boolean) {
  if (!dog) {
    const m = new Model();
    m.box(0xb5ada0, 0, 0.085, 0, 3.232, 0.17, 1.191);
    for (const s of sides) {
      m.post(ivory, s, 1.336, 0, 0.295, 2.41);
      m.post(porcelainBlue, s, 0.313, 0, 0.364, 0.26);
      for (let i = 0; i < 6; i++) {
        m.post(porcelainBlue, s, 0.46 + 0.35 * i, 0, 0.302, 0.039);
        for (const t of sides) m.oval(porcelainBlue, s, 0.641 + 0.35 * i, 0.144 * t, 0.08, 0.118, 0.033);
      }
      m.beam(porcelainBlue, [s, 2.721, 0], [s * 1.918, 2.909, 0], 0.14, 0.405);
    }
    m.box(ivory, 0, 1.98, 0, 3.108, 0.195, 0.179);
    m.box(ivory, 0, 2.523, 0, 3.724, 0.262, 0.359);
    m.box(porcelainBlue, 0, 2.721, 0, 2.086, 0.14, 0.405);
    m.box(porcelainBlue, 0, 2.237, 0.134, 0.353, 0.55, 0.126);
    return m;
  }
  const m = new Model();
  m.box(slate, 0, 0.186, 0, 2.047, 0.372, 1.75);
  m.box(0x908f85, 0, 0.452, 0, 2.134, 0.162, 1.842);
  m.oval(ivory, 0, 1.096, -0.212, 1.373, 1.37, 1.17);
  for (const s of sides) {
    m.oval(ivory, s * 0.333, 0.939, 0.374, 0.424, 0.947, 0.469);
    m.oval(ivory, s * 0.367, 0.633, 0.487, 0.521, 0.304, 0.636);
    m.oval(porcelainBlue, s * 0.484, 2.278, 0.124, 0.439, 0.596, 0.339).rotation.z = s * -0.482;
  }
  m.oval(ivory, 0, 1.912, 0.078, 1.461, 1.197, 1.446);
  for (const s of sides) {
    m.oval(porcelainBlue, s * 0.222, 1.996, 0.745, 0.127, 0.153, 0.071);
    for (let i = 0; i < 5; i++) m.oval(porcelainBlue, s * 0.622, 1.46 + i * 0.186, 0.38, 0.343, 0.278, 0.333);
  }
  m.oval(porcelainBlue, 0, 1.768, 0.81, 0.257, 0.134, 0.198);
  return m;
}

export function moji() {
  const m = new Model();
  m.box(0xb6a991, 0, 0.1, 0, 5.896, 0.2, 2.161);
  for (const s of sides) {
    m.box(0xd7bd96, s * 1.617, 0.941, 0, 2.436, 1.622, 1.866);
    m.box(slate, s * 1.617, 1.785, 0, 2.471, 0.162, 1.958);
    for (let i = 0; i < 5; i++) {
      const x = s * (0.773 + 0.443 * i);
      for (const y of [0.586, 1.347]) {
        m.box(glass, x, y, 0.947, 0.272, 0.463, 0.061);
        m.box(ivory, x, y, 0.981, 0.038, 0.485, 0.03);
      }
    }
    m.box(ivory, s * 1.616, 0.954, 0, 2.416, 0.107, 1.978);
  }
  m.box(0xe4cda8, 0, 1.214, 0.186, 1.598, 2.048, 2.16);
  m.part(new ConeGeometry(1.417, 1.002, 4).rotateY(Math.PI / 4), 0x417066, 0, 2.71, 0.186, 0.914, 1, 1.17);
  m.box(glass, 0, 0.667, 1.289, 1.125, 0.998, 0.066);
  for (const s of sides) m.post(ivory, s * 0.695, 0.983, 1.417, 0.149, 1.669);
  m.box(0x3c615c, 0, 1.423, 1.509, 1.557, 0.098, 0.664);
  m.post(ivory, 0, 1.876, 1.296, 0.529, 0.073).rotation.x = Math.PI / 2;
  m.box(ink, 0, 1.948, 1.339, 0.036, 0.189, 0.031);
  m.box(ink, 0.056, 1.879, 1.339, 0.152, 0.035, 0.034);
  return m;
}

export function wheelhouse() {
  const m = new Model();
  m.oval(0x8d8174, 0, 0.071, 0, 5.207, 0.142, 3.677);
  m.post(ink, 0, 0.185, 0.602, 1.387, 0.089);
  m.box(0x98776a, 0, 0.251, 0.602, 1.379, 0.052, 0.308);
  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.334;
    const stall = new Model();
    stall.position.set(2.133 * Math.sin(angle), 0, 0.753 - 2.133 * Math.cos(angle));
    stall.rotation.y = -angle;
    stall.box(0xa59e89, 0, 0.606, 0, 0.708, 1.211, 0.722);
    stall.box(0x534e49, 0, 0.562, 0.367, 0.556, 0.918, 0.049);
    stall.box(0x6a6761, 0, 1.206, -0.031, 0.77, 0.098, 0.885);
    for (const s of sides) stall.box(ink, s * 0.141, 0.161, 0.892, 0.027, 0.026, 1.049);
    m.add(stall);
  }
  return m;
}
