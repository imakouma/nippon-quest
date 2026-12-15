import { model, type Model, type Vec } from './geometry';
import { body, boots, face, gold, ink, ivory, sides } from './aomoriParts';

export function clay(guardian: boolean) {
  const m = model(),
    terracotta = '#bd8450',
    umber = '#784627';
  const w = guardian ? 0.804 : 0.747;
  for (const s of sides) {
    body(m, terracotta, [s * 0.321, 0.252, 0], [0.256, 0.252, 0.252], 0.44);
    body(m, umber, [s * 0.321, 0.065, 0], [0.254, 0.062, 0.24], 0.44);
    const elbow: Vec = [s * (guardian ? 0.804 : 0.647), guardian ? 0.679 : 0.722, 0.044];
    m.rod(terracotta, [s * 0.348, 0.812, 0], elbow, 0.198, 0.172);
    m.ell(terracotta, ...elbow, 0.188, 0.18, 0.171);
    if (guardian) {
      m.rod(terracotta, elbow, [s * 0.849, 0.523, 0.18], 0.174);
      m.ell(umber, s * 0.844, 0.504, 0.173, 0.168, 0.083, 0.167);
    }
  }
  const torso = body(m, terracotta, [0, 0.594, 0], [0.51, 0.423, 0.341], 0.64);
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i < 10; i++) {
      const x = (i - 5) * 0.082,
        y = 0.541 + j * 0.156 + (i % 2) * 0.06,
        t = 0.541 + j * 0.156 + ((i + 1) % 2) * 0.06;
      for (const s of sides)
        m.rod(umber, [x, y, s * torso(x, y)], [x + 0.082, t, s * torso(x + 0.082, t)], 0.024);
    }
  }
  const skin = body(m, terracotta, [0, 1.248, 0], [w, 0.48, 0.444], guardian ? 0.504 : 0.741);
  for (let i = guardian ? -2 : -1; i <= (guardian ? 2 : 1); i++) {
    m.rod(terracotta, [i * 0.267, 1.532, 0], [i * 0.267, 1.844 - Math.abs(i) * 0.073, 0], 0.132, 0.079);
    m.ell(terracotta, i * 0.267, 1.844 - Math.abs(i) * 0.073, 0, 0.08, 0.056, 0.08);
  }
  for (const s of sides) {
    const x = s * 0.38,
      y = 1.27,
      z = skin(x, y);
    body(m, '#3a2223', [x, y, z], [0.266, 0.189, 0.067], guardian ? 0.41 : 0.78);
    body(m, '#ffe6b6', [x, y, z + 0.04], [0.214, 0.143, 0.054], guardian ? 0.419 : 0.76);
    m.rod('#392526', [x - 0.233, y, z + 0.096], [x + 0.233, y, z + 0.096], 0.028);
    m.ell('#f79381', x + s * 0.142, 1.049, skin(x + s * 0.142, 1.049), 0.069, 0.037, 0.033);
    if (guardian) m.rod(umber, [s * 0.569, 0.908, 0.204], [0, 0.79, 0.417], 0.027);
  }
  m.ell(ink, 0, 1.077, 0.443, 0.047, 0.071, 0.033);
  if (guardian) {
    m.ell('#439837', 0, 0.747, 0.467, 0.139, 0.128, 0.089);
    m.ell('#18492b', 0, 0.762, 0.551, 0.052, 0.053, 0.017);
    m.rod('#459c43', [0.051, 0.693, 0.465], [-0.076, 0.524, 0.437], 0.085, 0.044);
  }
  return m;
}

export function lacquer(crowned: boolean) {
  const m = model(),
    brown = '#401e23',
    brass = '#ed9720';
  boots(m, '#733d21', 0.421);
  const skin = body(m, brown, [0, 0.879, 0], [0.893, 0.742, 0.761], 0.806);
  for (let i = 0; i < 3; i++) {
    const h = [0.369, 0.585, 1.418][i]!,
      d = skin(0, h) + 0.031,
      w = (d * 0.893) / 0.761;
    if (!crowned && i === 0) continue;
    body(m, brass, [0, h, 0], [w, 0.058, d], 0.77);
    body(m, gold, [0, h + 0.015, 0], [w + 0.008, 0.038, d + 0.008], 0.77);
  }
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 19; i++) {
      const angle = (i * Math.PI * 2) / 19 + j * 0.238,
        y = [0.463, 1.173, 1.285][j]! + 0.038 * Math.sin(i * 2.97);
      const width = skin(0, y) / 0.761;
      const s = Math.sin(angle),
        c = Math.cos(angle),
        k = (Math.abs(s) ** 2.48 + Math.abs(c) ** 2.48) ** (-1 / 2.48);
      m.ell(
        (i + j) % 3 ? '#f44632' : '#ffcd4e',
        width * 0.893 * s * k,
        y,
        width * 0.761 * c * k,
        0.041,
        0.039,
        0.027,
        0,
        angle,
        0.16,
      );
    }
  }
  face(m, skin, 0.946, 0.352, 0.92);
  m.ell('#ffdfb1', -0.553, 1.135, skin(-0.553, 1.135), 0.034, 0.108, 0.032, 0, -0.64, -0.45);
  m.ell('#ffbf20', 0, 1.511, 0, 0.643, 0.211, 0.574, 0, 0, 0, 28);
  if (crowned) {
    for (let i = 0; i < 5; i++) {
      const a = (2 * i * Math.PI) / 5,
        x = 0.475 * Math.sin(a),
        z = 0.411 * Math.cos(a);
      m.rod(gold, [x * 0.86, 1.558, z * 0.86], [x, 1.741, z], 0.126, 0.026);
      m.ell('#ffdf64', x, 1.748, z, 0.059, 0.059, 0.059);
    }
    m.ell('#ffdf62', 0, 1.723, 0, 0.128, 0.11, 0.128);
  }
  return m;
}

function sesame(m: Model, x: number, y: number, z: number, r: number) {
  m.ell('#ffca72', x, y, z, r, r * 0.942, r * 0.31, 0, 0, 0, 36);
  const skin = body(m, '#db9245', [x, y, z], [r * 0.901, r * 0.841, r * 0.337], 0.83);
  for (let i = 0; i < 13; i++) {
    const a = (2 * i * Math.PI) / 13,
      u = x + r * 0.675 * Math.sin(a),
      v = y + r * 0.626 * Math.cos(a);
    for (const s of sides)
      m.ell('#7c4024', u, v, s * skin(u, v), r * 0.031, r * 0.047, r * 0.029, 0, 0, Math.sin(i) * 1.5);
  }
  return skin;
}

export function cracker() {
  const m = model();
  boots(m, '#6c3629', 0.421);
  const skin = sesame(m, 0, 1, 0, 0.912);
  face(m, skin, 1.032, 0.339, 0.961, 'calm');
  return m;
}

export function pot() {
  const m = model(),
    iron = '#46465d';
  boots(m, iron, 0.354);
  const soup = body(m, '#ef932e', [0, 0.596, 0], [0.628, 0.398, 0.383], 0.44);
  m.ell('#da4931', 0, 0.268, 0, 0.633, 0.089, 0.404);
  for (const i of [-1, 0, 1])
    for (const j of [0, 1]) {
      const x = i * 0.276,
        y = 0.456 + j * 0.172;
      m.ell('#ed4829', x, y, soup(x, y), 0.044, 0.047, 0.021);
    }
  for (const s of sides) {
    m.ell('#b97a49', s * 0.649, 0.628, 0, 0.153, 0.18, 0.189);
    m.ell(iron, s * 0.636, 1.246, 0, 0.256, 0.099, 0.172);
    m.ell('#262638', s * 0.636, 1.252, 0, 0.171, 0.047, 0.19);
    for (let k = 0; k < 4; k++)
      m.ell(
        '#e2e5f8',
        s * 0.317 + Math.sin(k * 1.54) * 0.05,
        1.534 + k * 0.094,
        0.03,
        0.093 - k * 0.014,
        0.092,
        0.077 - k * 0.012,
      );
  }
  const skin = body(m, '#e9b069', [0, 1.034, 0], [0.53, 0.309, 0.394], 0.55);
  face(m, skin, 1.047, 0.195, 0.739, 'calm');
  body(m, iron, [0, 1.358, 0], [0.643, 0.226, 0.532], 0.55);
  m.ell('#62687d', 0, 1.246, 0, 0.734, 0.079, 0.594);
  m.ell('#87899b', 0, 1.494, 0, 0.526, 0.074, 0.454);
  m.ell(ivory, -0.282, 1.53, 0.282, 0.127, 0.043, 0.062);
  return m;
}
