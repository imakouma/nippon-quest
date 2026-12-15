import { type Model, type Vec, sub, cross, unit } from './geometry';
import { surface, shape, type Section } from './heroShape';

const { sin, cos, PI } = Math;
const dark = '#332e3b',
  mid = '#4a424e',
  light = '#584e59';
export const skin = '#ffbd8c';

// Broad, curved locks flatten at the roots and taper to points at the ends.
function lock(m: Model, color: string, a: Vec, b: Vec, c: Vec, d: Vec, guide: Vec, r: number, depth = 0.54) {
  const spine = (t: number): Vec => {
    const u = 1 - t;
    return a.map(
      (v, k) => v * u * u * u + 3 * b[k]! * t * u * u + 3 * c[k]! * t * t * u + d[k]! * t * t * t,
    ) as Vec;
  };
  const rows = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16,
      p = spine(t);
    const tangent = unit(sub(spine(t + 0.001), spine(t - 0.001)));
    const minor = unit(cross(guide, tangent)),
      major = cross(tangent, minor);
    const width = r * (0.018 + 0.982 * sin(PI * (0.065 + 0.935 * t)) ** 0.73);
    return Array.from({ length: 12 }, (_, j) => {
      const theta = (j * PI) / 6;
      return p.map((v, k) => v + width * (major[k]! * sin(theta) + depth * minor[k]! * cos(theta))) as Vec;
    });
  });
  surface(m, color, rows);
}

function hair(m: Model) {
  m.ell(dark, 0, 2.173, -0.025, 0.447, 0.418, 0.394, 0, 0, 0, 32);
  m.ell(mid, 0, 2.343, 0.039, 0.428, 0.276, 0.365, 0, 0, 0, 28);
  const crown: Vec = [-0.044, 2.604, 0.106];
  // Shingled nape under the longer crown. Stagger the tips so they read from the rear.
  for (let j = -4; j <= 4; j++) {
    const angle = j * 0.345;
    const radial = (r: number, y: number, delta = 0): Vec => [
      r * sin(angle + delta),
      y,
      0.025 - r * cos(angle + delta),
    ];
    const guide: Vec = [cos(angle), 0, sin(angle)];
    lock(
      m,
      j % 2 ? '#403844' : '#39333f',
      radial(0.36, 2.3),
      radial(0.602, 2.18),
      radial(0.46, 1.84),
      radial(0.398, 1.718 + 0.014 * Math.abs(j) + 0.045 * (j % 2 === 0 ? 0 : 1), 0.098),
      guide,
      0.12,
      0.65,
    );
  }
  for (let j = -3; j <= 3; j++) {
    const angle = j * 0.453;
    const radial = (r: number, y: number, delta = 0): Vec => [
      r * sin(angle + delta),
      y,
      0.028 - r * cos(angle + delta),
    ];
    lock(
      m,
      j % 2 ? light : '#514854',
      crown,
      radial(0.42, 2.663),
      radial(0.688, 2.184),
      radial(0.516, 1.996 + 0.015 * Math.abs(j) + 0.038 * cos(4 * j), j * 0.105),
      [cos(angle), 0, sin(angle)],
      0.151,
      0.55,
    );
  }
  for (const s of [-1, 1]) {
    // A dark undercut closes the temple between the cheek and the swept layers.
    m.ell(dark, s * 0.364, 2.21, 0.131, 0.13, 0.237, 0.192, 0, 0, 0, 22);
    lock(
      m,
      mid,
      [s * 0.155, 2.528, 0.265],
      [s * 0.506, 2.484, 0.299],
      [s * 0.495, 2.081, 0.207],
      [s * 0.491, 2.031, 0.021],
      [0, 0.7, 1],
      0.149,
      0.56,
    );
    // Swept-back flicks catch the light above the ears.
    lock(
      m,
      mid,
      [s * 0.104, 2.473, 0.162],
      [s * 0.535, 2.49, 0.095],
      [s * 0.483, 2.07, -0.196],
      [s * 0.507, 1.917, -0.352],
      [0, 1, 0.88],
      0.146,
      0.62,
    );
    lock(
      m,
      light,
      crown,
      [s * 0.498, 2.667, 0.089],
      [s * 0.437, 2.137, -0.219],
      [s * 0.609, 2.249, -0.34],
      [0, 1, -0.79],
      0.128,
      0.65,
    );
    lock(
      m,
      light,
      crown,
      [s * 0.3, 2.683, -0.162],
      [s * 0.449, 2.108, -0.405],
      [s * 0.402, 2.219, -0.618],
      [1, 0.66, 0],
      0.131,
      0.59,
    );
    lock(
      m,
      mid,
      [s * 0.119, 2.43, 0.314],
      [s * 0.434, 2.37, 0.344],
      [s * 0.445, 2.066, 0.3],
      [s * 0.367, 1.917, 0.305],
      [1, 0, -s],
      0.099,
    );
  }
  // The fringe parts off-centre, leaving the brows and most of each eye visible.
  lock(
    m,
    mid,
    crown,
    [-0.417, 2.599, 0.32],
    [-0.489, 2.204, 0.295],
    [-0.448, 2.049, 0.262],
    [0.95, 0, 1],
    0.15,
  );
  lock(
    m,
    light,
    crown,
    [-0.305, 2.563, 0.501],
    [-0.434, 2.259, 0.392],
    [-0.326, 1.968, 0.393],
    [1, 0, 1],
    0.118,
  );
  lock(
    m,
    mid,
    crown,
    [0.373, 2.633, 0.303],
    [0.419, 2.217, 0.187],
    [0.557, 2.18, 0.086],
    [0.8, 0, -1],
    0.154,
  );
  lock(
    m,
    light,
    crown,
    [0.303, 2.615, 0.51],
    [0.233, 2.202, 0.536],
    [0.437, 2.083, 0.368],
    [1, 0, -0.73],
    0.156,
  );
  lock(m, mid, crown, [-0.17, 2.531, 0.494], [-0.081, 2.192, 0.586], [0.071, 2.068, 0.559], [1, 0, 0], 0.111);
  lock(m, light, crown, [-0.031, 2.553, 0.48], [0.036, 2.365, 0.533], [0.139, 2.311, 0.536], [1, 0, 0], 0.08);
  m.part(10);
  lock(
    m,
    mid,
    [-0.048, 2.569, 0.092],
    [-0.165, 2.797, 0.043],
    [0.099, 2.887, 0.33],
    [0.203, 2.76, 0.42],
    [1, 0, -0.48],
    0.083,
    0.76,
  );
}

export function heroHead(m: Model) {
  const face: Section[] = [
    [0, 1.724, 0.18, 0.012, 0.016],
    [0, 1.737, 0.179, 0.119, 0.114],
    [0, 1.768, 0.166, 0.22, 0.212],
    [0, 1.824, 0.142, 0.312, 0.315],
    [0, 1.9, 0.117, 0.386, 0.395],
    [0, 1.982, 0.092, 0.414, 0.436],
    [0, 2.078, 0.08, 0.43, 0.444],
    [0, 2.174, 0.061, 0.439, 0.436],
    [0, 2.281, 0.046, 0.419, 0.408],
    [0, 2.393, 0.046, 0.356, 0.305],
    [0, 2.476, 0.039, 0.181, 0.173],
    [0, 2.48, 0.046, 0.015, 0.014],
  ];
  shape(m, skin, face, false, 48);
  // Lay the eyes, eyebrows and smile on the cheek surface rather than protruding from it.
  function front(x: number, y: number) {
    const i = face.findIndex((row) => row[1] > y);
    const a = face[i - 1]!,
      b = face[i]!;
    const f = (y - a[1]) / (b[1] - a[1]);
    const radius = a[3] + f * (b[3] - a[3]);
    return (
      a[2] + f * (b[2] - a[2]) + (a[4]! + f * (b[4]! - a[4]!)) * Math.sqrt(Math.max(0, 1 - (x / radius) ** 2))
    );
  }
  function detail(color: string, x: number, y: number, z: number, w: number, h: number, tilt = 0) {
    const start = m.vertices.length;
    m.ell(color, x, y, z, w, h, 0.004, 0, 0, tilt, 18);
    for (let i = start; i < m.vertices.length; i += 9) {
      const px = m.vertices[i]!,
        py = m.vertices[i + 1]!;
      m.vertices[i + 2]! += front(px, py);
      const normal = unit([px * 2.4, (py - 2.025) * 2.4, 1]);
      for (let k = 0; k < 3; k++) m.vertices[i + 3 + k] = normal[k]!;
    }
  }
  for (const s of [-1, 1]) {
    m.ell(skin, s * 0.418, 1.925, 0.139, 0.108, 0.107, 0.079, 0, 0, 0, 20);
    m.ell('#e59466', s * 0.452, 1.932, 0.184, 0.055, 0.067, 0.035, 0, s * 0.42);
    m.ell(skin, s * 0.454, 1.906, 0.194, 0.033, 0.035, 0.028);
    detail('#583631', s * 0.18, 2.154, 0.003, 0.082, 0.014, s * 0.115);
    detail('#44252b', s * 0.173, 2.013, 0.004, 0.09, 0.102, -s * 0.1);
    detail('#fff8e9', s * 0.173, 2.001, 0.008, 0.087, 0.097, -s * 0.1);
    detail('#613722', s * 0.168, 2.004, 0.012, 0.062, 0.085);
    detail('#a76635', s * 0.169, 1.969, 0.015, 0.043, 0.041);
    detail('#301e25', s * 0.168, 2.018, 0.018, 0.039, 0.058);
    detail('#fffcf2', s * 0.168 + 0.024, 2.056, 0.023, 0.012, 0.016);
    detail('#ffd483', s * 0.168 - 0.02, 1.952, 0.021, 0.012, 0.006);
  }
  m.ell('#ffb27b', 0, 1.922, 0.514, 0.031, 0.03, 0.03);
  for (let j = -4; j < 4; j++) {
    const lip = (k: number): Vec => {
      const x = k * 0.017,
        y = 1.844 + 0.001 * k * k;
      return [x, y, front(x, y) + 0.003];
    };
    m.rod('#9a4838', lip(j), lip(j + 1), 0.005, 0.005, 6);
  }
  hair(m);
}
