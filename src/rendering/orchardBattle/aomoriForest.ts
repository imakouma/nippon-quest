import { model, type Model, type Vec } from './geometry';
import { shape } from './heroShape';
import { body, boots, face, gold, ink, ivory, leaf, navy, sides, sprout } from './aomoriParts';

export function cherry(raft: boolean) {
  const m = model();
  if (raft) {
    m.ell('#228ce7', 0, 0.108, 0, 1.06, 0.108, 0.77, 0, 0, 0, 32);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      m.ell('#b9f5ff', 1.012 * Math.sin(a), 0.154, 0.689 * Math.cos(a), 0.133, 0.068, 0.088, 0, a);
    }
    for (let i = -2; i <= 2; i++) {
      m.rod('#b9753b', [i * 0.36, 0.302, -0.578], [i * 0.36, 0.302, 0.578], 0.192, 0.192, 16);
      m.ell('#e6ab65', i * 0.36, 0.302, 0.581, 0.14, 0.139, 0.016);
      m.ell('#743b26', i * 0.36, 0.302, 0.602, 0.043, 0.043, 0.01);
    }
  } else boots(m, ink, 0.406);
  const y = raft ? 0.976 : 0.878;
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) * Math.PI) / 5;
    m.ell(
      i % 2 ? '#ff93af' : '#ff84a4',
      0.68 * Math.sin(a),
      y + 0.375 * Math.cos(a),
      -0.045,
      0.314,
      0.343,
      0.434,
      0,
      0,
      -a,
    );
  }
  const skin = body(m, '#ff91ad', [0, y, 0], [0.865, 0.59, 0.563], 0.84);
  face(m, skin, y - 0.034, 0.309, 0.9, 'calm');
  m.part(7);
  sprout(m, 0, y + 0.55, 0, 1.05);
  if (raft) sprout(m, 0, y + 0.55, 0, -0.9);
  m.part(0);
  for (const s of sides) {
    for (let i = 0; i < (raft ? 4 : 1); i++) {
      const a = 0.85 * i,
        x = s * (0.49 + 0.18 * Math.sin(a)),
        h = y + 0.342 * Math.cos(a);
      m.ell('#ffdce6', x, h, skin(x, h), 0.038, 0.045, 0.023);
    }
  }
  return m;
}

const bark = '#815233';
function root(m: Model, x: number, z: number) {
  shape(
    m,
    bark,
    [
      [x, 0.038, z, 0.036],
      [x * 0.87, 0.117, z * 0.87, 0.105],
      [x * 0.48, 0.213, z * 0.48, 0.115],
      [x * 0.35, 0.237, z * 0.35, 0.032],
    ],
    true,
    12,
  );
}
export function beech(old: boolean) {
  const m = model();
  for (const s of sides) {
    root(m, s * 0.831, 0.2);
    root(m, s * 0.587, -0.45);
    if (old) root(m, s * 0.347, 0.563);
  }
  const w = old ? 0.563 : 0.41;
  const trunk = body(m, '#afaac0', [0, 0.577, 0], [w, 0.526, 0.428], 0.43);
  for (const s of sides) {
    if (!old) {
      const tip: Vec = [s * 0.738, 0.76, 0];
      m.rod(bark, [s * 0.24, 0.427, 0], tip, 0.094, 0.042);
      m.ell(leaf, ...tip, 0.132, 0.062, 0.072, 0, 0, s * 0.526);
    }
    for (const k of [0, 1]) {
      const x = s * w * (k ? 0.786 : 0.55),
        y = k ? 0.399 : 0.275;
      for (const front of sides)
        m.ell('#f5e9de', x, y, front * trunk(x, y), 0.068, 0.057, 0.032, 0, front * s * 0.45);
    }
    m.rod(bark, [s * 0.714, 1.252, 0], [s * 0.72, 0.937, 0], 0.027);
    m.rod('#a6672f', [s * 0.72, 0.82, 0], [s * 0.72, 0.946, 0], 0.009, 0.079, 5);
  }
  face(m, trunk, 0.671, old ? 0.223 : 0.177, 0.73, old ? 'stern' : 'smile');
  for (let tier = 0; tier < (old ? 2 : 1); tier++) {
    const cy = old ? 1.137 + 0.338 * tier : 1.337,
      radius = tier ? 0.468 : 0.64;
    m.ell('#2a8232', 0, cy - 0.108, 0, radius + 0.241, old ? 0.271 : 0.392, radius + 0.069);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        x = Math.cos(a) * radius * 0.871,
        z = Math.sin(a) * radius * 0.644;
      m.ell(
        i % 2 ? '#59bd3d' : '#4bb63b',
        x,
        cy + Math.sin(i * 3) * 0.034,
        z,
        radius * 0.57,
        old ? 0.306 : 0.414,
        radius * 0.52,
      );
      m.ell('#85d656', x - 0.051, cy + (old ? 0.255 : 0.355), z, 0.148, 0.071, 0.121);
    }
    m.ell('#5ec447', 0, cy + 0.122, 0, 0.471, old ? 0.291 : 0.43, 0.511);
  }
  if (old) {
    m.ell('#2464bd', 0.446, 1.835, 0.169, 0.155, 0.113, 0.096, 0, 0, 0.2);
    m.ell('#3586d4', 0.378, 1.921, 0.176, 0.108, 0.102, 0.094);
    m.ell(ivory, 0.437, 1.824, 0.229, 0.083, 0.066, 0.065);
    m.ell(ink, 0.359, 1.947, 0.263, 0.027, 0.027, 0.016);
    m.rod(gold, [0.307, 1.928, 0.175], [0.191, 1.908, 0.175], 0.045, 0.004);
    m.rod(navy, [0.53, 1.837, 0.161], [0.702, 1.953, 0.155], 0.071, 0.01);
  }
  return m;
}

export function moss(giant: boolean) {
  const m = model(),
    stone = '#77798b',
    grass = '#63bd29';
  if (giant) {
    boots(m, '#42533f', 0.448, 1.148);
    body(m, stone, [0, 0.656, 0], [0.645, 0.451, 0.422], 0.48);
    body(m, '#399634', [0, 0.892, 0], [0.727, 0.207, 0.486], 0.62);
    const skin = body(m, stone, [0, 1.263, 0], [0.691, 0.348, 0.483], 0.52);
    for (const s of sides) {
      m.part(6);
      m.rod(stone, [s * 0.611, 0.879, 0], [s * 0.872, 0.481, 0.054], 0.195, 0.176);
      m.ell('#48614e', s * 0.867, 0.455, 0.092, 0.205, 0.193, 0.209);
      m.ell(grass, s * 0.716, 0.896, 0.01, 0.204, 0.157, 0.225);
      m.part(0);
      m.ell('#ffe567', s * 0.265, 1.293, skin(s * 0.265, 1.293), 0.069, 0.086, 0.022);
    }
    body(m, '#5ddcff', [0, 0.685, 0.438], [0.179, 0.235, 0.049], 0.33);
    for (let i = 0; i < 6; i++)
      m.ell(ivory, Math.cos(i * 2) * 0.095, 0.504 + 0.06 * i, 0.491, 0.042, 0.033, 0.014);
    m.ell(ink, 0, 1.153, 0.489, 0.139, 0.036, 0.025);
  } else {
    const stoneSkin = body(m, stone, [0, 0.33, 0], [0.963, 0.33, 0.589], 0.58);
    for (const s of sides) m.ell('#545465', s * 0.55, 0.299, stoneSkin(s * 0.55, 0.299), 0.084, 0.044, 0.032);
    body(m, ink, [0, 0.314, 0.586], [0.068, 0.101, 0.019], 0.45);
  }
  const w = giant ? 0.724 : 1.039,
    h = giant ? 1.586 : 0.891,
    r = giant ? 0.192 : 0.485;
  const skin = body(m, grass, [0, h, 0], [w, r, w * 0.681], 0.76);
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7,
      x = Math.cos(a) * w * 0.88,
      z = Math.sin(a) * w * 0.571;
    m.ell(i % 2 ? '#53ae22' : grass, x, h - r * 0.47, z, 0.12, 0.101 + (i % 3) * 0.032, 0.123);
    const u = x * 0.911,
      t = h + r * (0.57 + 0.16 * Math.cos(i * 3));
    m.ell(i % 2 ? '#87d534' : '#b3e945', u, t, Math.sign(z) * skin(u, t), 0.055, 0.048, 0.038);
  }
  if (!giant) face(m, skin, 0.934, 0.412, 1, 'calm');
  for (const s of sides) {
    const x = s * w * 0.44,
      y = h + r * 0.944;
    if (giant) m.ell('#78d32c', x, y, 0, 0.115, 0.115, 0.119);
    else {
      shape(m, '#4dbce8', [
        [x, y - 0.044, 0, 0.01],
        [x, y, 0, 0.092],
        [x, y + 0.104, 0, 0.116],
        [x, y + 0.211, 0, 0.074],
        [x, y + 0.304, 0, 0.003],
      ]);
      m.ell('#f2ffff', x - 0.031, y + 0.114, 0.093, 0.034, 0.061, 0.023);
    }
  }
  return m;
}
