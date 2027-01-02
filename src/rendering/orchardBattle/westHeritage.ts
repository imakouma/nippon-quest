import { model, type Model, type Vec } from './geometry';
import { shape, surface, type Section } from './heroShape';
import { body, boots, face, sides, ivory, ink, navy, gold, sprout } from './aomoriParts';

const { cos, sin, PI } = Math;
const aqua = '#61d8fb';

function nigoron() {
  const m = model();
  for (const s of sides) {
    m.part(15);
    shape(
      m,
      aqua,
      [
        [s * 0.108, 0.361, 0, 0.139, 0.108],
        [s * 0.194, 0.218, 0.012, 0.135, 0.125],
        [s * 0.39, 0.112, 0.043, 0.141, 0.147],
        [s * 0.555, 0.027, 0.06, 0.017, 0.048],
      ],
      true,
    );
    m.rod('#2885d3', [s * 0.152, 0.262, 0.113], [s * 0.426, 0.075, 0.17], 0.033, 0.012);
    m.part(5);
    shape(
      m,
      aqua,
      [
        [s * 0.497, 0.815, 0.007, 0.158, 0.069],
        [s * 0.731, 0.733, 0.028, 0.151, 0.1],
        [s * 0.88, 0.578, 0.062, 0.114, 0.083],
        [s * 0.918, 0.433, 0.12, 0.006],
      ],
      true,
    );
    m.rod('#2c8bce', [s * 0.598, 0.811, 0.084], [s * 0.859, 0.573, 0.16], 0.046, 0.009);
    m.part(0);
  }
  shape(
    m,
    aqua,
    [
      [0, 1.437, 0, 0.118, 0.103],
      [-0.011, 1.658, 0.019, 0.173, 0.097],
      [0.014, 1.846, 0, 0.118, 0.072],
      [0.211, 1.79, 0.014, 0.004],
    ],
    true,
  );
  const skin = body(m, '#e2a354', [0, 0.91, 0], [0.668, 0.732, 0.571]);
  m.ell('#ffe1ae', 0, 0.635, 0.216, 0.46, 0.463, 0.358);
  face(m, skin, 1.248, 0.283, 1.039, 'calm');
  m.ell(ink, 0, 1.052, skin(0, 1.052) + 0.012, 0.103, 0.078, 0.045);
  m.ell('#ff9293', 0, 1.05, skin(0, 1.05) + 0.044, 0.075, 0.051, 0.022);
  m.ell('#713747', 0, 1.05, skin(0, 1.05) + 0.061, 0.042, 0.023, 0.012);
  for (const s of sides) {
    for (let row = 0; row < 3; row++) {
      const h = 1.018 - row * 0.119;
      for (const x of [0.348 + 0.033 * (row % 2), 0.523 + 0.033 * (row % 2)]) {
        for (const d of sides) {
          const end = s * (x + d * 0.072);
          m.rod(
            '#ba6b37',
            [s * x, h - 0.036, skin(s * x, h - 0.036) + 0.007],
            [end, h + 0.014, skin(end, h + 0.014) + 0.008],
            0.016,
            0.01,
          );
        }
      }
    }
  }
  return m;
}

function toudain() {
  const m = model();
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    m.ell(
      i % 2 ? '#637797' : '#475e82',
      0.428 * sin(a),
      0.138,
      0.389 * cos(a),
      0.226,
      0.138,
      0.175,
      0,
      a,
      0,
      9,
    );
  }
  m.rod('#f5fbff', [0, 0.148, 0], [0, 1.265, 0], 0.462, 0.332, 32);
  m.rod(navy, [0, 0.212, 0], [0, 0.256, 0], 0.466, 0.455, 32);
  m.ell(navy, 0, 0.371, 0.442, 0.084, 0.129, 0.022);
  m.ell(gold, 0.035, 0.364, 0.464, 0.015, 0.015, 0.013);
  face(
    m,
    (x, y) => Math.sqrt(Math.max(0, (0.462 - (0.13 * (y - 0.148)) / 1.117) ** 2 - x * x)),
    0.895,
    0.163,
    0.862,
  );
  m.rod(navy, [0, 1.213, 0], [0, 1.29, 0], 0.419, 0.44, 32);
  m.rod('#afdbf6', [0, 1.287, 0], [0, 1.328, 0], 0.421, 0.41, 32);
  m.rod('#fff0a5', [0, 1.319, 0], [0, 1.59, 0], 0.274, 0.274, 16);
  for (let i = 0; i < 8; i++) {
    const a = (PI * (i + 0.5)) / 4,
      x = 0.272 * sin(a),
      z = 0.272 * cos(a);
    m.rod(navy, [x, 1.309, z], [x, 1.6, z], 0.019);
  }
  for (const s of sides) {
    m.rod('#ffdb58', [s * 0.244, 1.456, 0], [s * 0.933, 1.456, 0], 0.016, 0.124, 8);
    m.rod('#fff5af', [s * 0.329, 1.456, 0.022], [s * 0.94, 1.456, 0.085], 0.012, 0.069, 8);
  }
  m.rod(navy, [0, 1.579, 0], [0, 1.76, 0], 0.375, 0.055, 24);
  m.ell(gold, 0, 1.767, 0, 0.076, 0.077, 0.076);
  surface(
    m,
    gold,
    Array.from({ length: 9 }, (_, j) =>
      Array.from({ length: 32 }, (_, i): Vec => {
        const a = (i * PI) / 16,
          b = (j * PI) / 4,
          r = 0.316 + 0.029 * cos(b);
        return [r * sin(a), 1.934 + 0.029 * sin(b) - 0.041 * cos(a), r * cos(a)];
      }),
    ),
  );
  return m;
}

function nashikoron() {
  const m = model();
  boots(m, '#3a9956', 0.317, 1.043);
  const skin = body(m, '#badf58', [0, 0.845, 0], [0.83, 0.712, 0.742], 0.937);
  face(m, skin, 0.903, 0.245, 1.177);
  m.part(7);
  m.ell('#81ad42', 0, 1.531, 0, 0.177, 0.042, 0.135);
  m.rod('#79462c', [0, 1.533, 0], [-0.058, 1.843, 0], 0.06, 0.042);
  sprout(m, -0.03, 1.693, 0.003, 1.176);
  m.part(0);
  // Stagger the rows around the skin and spare the eyes and cheeks.
  for (let i = 0; i < 5; i++) {
    const y = 0.408 + i * 0.235;
    for (let j = 0; j < 13; j++) {
      const a = ((j + i * 0.52) * 2 * PI) / 13;
      if (cos(a) > 0.617 && i >= 1 && i <= 2) continue;
      const x = (sin(a) * skin(0, y) * 0.83) / 0.742;
      const z = Math.sign(cos(a)) * skin(x, y);
      m.ell('#d19d45', x, y, z, 0.022, 0.022, 0.022, 0, 0, 0, 8);
    }
  }
  m.ell('#fffbb6', -0.397, 1.306, skin(-0.397, 1.306), 0.081, 0.039, 0.027, 0, 0, 0.534);
  return m;
}

function shijimin() {
  const m = model(),
    shell = '#344462',
    silver = '#b7d4ed';
  const skin = body(m, '#ffe3b6', [0, 0.798, 0.066], [0.749, 0.416, 0.636], 0.878);
  face(m, skin, 0.861, 0.233, 1.037);
  for (const s of sides) {
    // Two domes with concentric growth rings and a rounded silver lip.
    const lip = 0.811 + s * 0.265,
      h = s === 1 ? 0.667 : 0.548;
    const ring = (t: number, bump = 0): Section => [
      0,
      lip + s * h * t,
      -0.038,
      0.892 * Math.sqrt(1 - t * t) + bump,
      0.785 * Math.sqrt(1 - t * t) + bump,
    ];
    const dome = Array.from({ length: 17 }, (_, i) => ring(((s === 1 ? i : 16 - i) * 0.9999) / 16));
    shape(m, shell, dome, false, 32);
    m.ell(silver, 0, lip, -0.038, 0.908, 0.052, 0.799, 0, 0, 0, 32);
    for (const t of [0.313, 0.577, 0.766]) {
      shape(
        m,
        '#566c92',
        [ring(t - s * 0.025, 0.009), ring(t, 0.015), ring(t + s * 0.025, 0.009)],
        false,
        32,
      );
    }
  }
  m.ell(shell, 0, 1.734, -0.078, 0.146, 0.079, 0.117);
  m.ell(silver, -0.338, 1.572, 0.367, 0.068, 0.108, 0.038, -0.63, -0.3, -0.41);
  for (const [x, y, r] of [
    [-0.992, 1.312, 0.078],
    [0.924, 1.58, 0.105],
    [1.039, 1.769, 0.05],
  ] as const) {
    m.ell(aqua, x, y, 0, r, r, r);
    m.ell(ivory, x - r * 0.27, y + r * 0.33, r * 0.806, r * 0.303, r * 0.303, r * 0.232);
  }
  return m;
}

function pukufuku() {
  const m = model(),
    blue = '#3185db',
    r = 0.801;
  // Both hemispheres meet along the same circular seam, level with the mouth.
  for (const s of sides) {
    const rows: Section[] = Array.from({ length: 13 }, (_, i) => {
      const a = ((s === 1 ? i : i - 12) * PI) / 24;
      return [0, 0.858 + r * sin(a), 0, Math.max(0.002, r * cos(a))];
    });
    shape(m, s === 1 ? blue : '#fffbec', rows, false, 32);
    m.ell(ivory, s * 0.734, 0.954, 0.29, 0.086, 0.186, 0.177, 0, s * 0.364);
    m.ell(navy, s * 0.772, 0.958, 0.306, 0.078, 0.134, 0.139, 0, s * 0.364);
    m.part(5);
    m.ell(aqua, s * 0.789, 0.723, 0.028, 0.229, 0.108, 0.158, 0, 0, -s * 0.375);
    m.part(15);
    m.ell(aqua, s * 0.124, 0.924, -0.849, 0.106, 0.303, 0.111, 0, 0, -s * 0.412);
    m.part(0);
    for (const [x, y] of [
      [0.17, 1.557],
      [0.383, 1.422],
      [0.58, 1.238],
    ] as const) {
      const z = Math.sqrt(r * r - x * x - (y - 0.858) ** 2);
      for (const f of sides) m.ell(navy, s * x, y, f * z, 0.069, 0.059, 0.063);
    }
  }
  const skin = (x: number, y: number) => Math.sqrt(Math.max(0, r * r - x * x - (y - 0.858) ** 2));
  face(m, skin, 1.103, 0.267, 1.116);
  m.ell(ink, 0, 0.892, 0.799, 0.143, 0.081, 0.045);
  for (const s of sides) m.ell(ivory, s * 0.046, 0.907, 0.837, 0.043, 0.055, 0.019);
  for (let j = 0; j < 9; j++) {
    const a = (j * 2 * PI) / 9;
    m.rod(
      '#d1e8f7',
      [0.58 * sin(a), 0.392, 0.58 * cos(a)],
      [0.71 * sin(a), 0.287, 0.71 * cos(a)],
      0.081,
      0.006,
    );
  }
  shape(
    m,
    aqua,
    [
      [0, 1.598, -0.041, 0.136, 0.137],
      [0, 1.746, -0.113, 0.085, 0.119],
      [0, 1.823, -0.233, 0.005],
    ],
    true,
  );
  return m;
}

export function westHeritage(id: string): Model | undefined {
  switch (id) {
    case 'shiga-nigoron':
      return nigoron();
    case 'wakayama-toudain':
      return toudain();
    case 'tottori-nashikoron':
      return nashikoron();
    case 'shimane-shijimin':
      return shijimin();
    case 'yamaguchi-pukufuku':
      return pukufuku();
    default:
      return undefined;
  }
}
