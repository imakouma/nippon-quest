import { model, type Model } from './geometry';
import { shape } from './heroShape';
import { body, boots, gold, ink, ivory, navy, sides } from './aomoriParts';

function pinwheel(m: Model, x: number, y: number, z: number, r: number) {
  const blades = ['#ed3233', '#f7c629', '#1888ef', '#23a955'];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      s = Math.sin(a),
      c = Math.cos(a);
    m.face(
      blades[i]!,
      [x, y, z],
      [x + r * (-c + s), y + r * (c + s), z + 0.02],
      [x + r * s, y + r * c, z + 0.085],
    );
    m.face(
      blades[i]!,
      [x, y, z],
      [x + r * s, y + r * c, z + 0.085],
      [x + r * 0.37 * (s + c), y + r * 0.37 * (c - s), z],
    );
  }
  m.ell(ivory, x, y, z + 0.046, r * 0.194, r * 0.194, r * 0.166);
}

export function owl(elder: boolean) {
  const m = model(),
    violet = '#6433aa',
    lilac = '#ac83eb';
  boots(m, gold, 0.311, 0.75);
  const skin = body(m, '#8650cb', [0, 0.759, 0], [0.714, 0.606, 0.468], 0.715);
  m.ell(lilac, 0, 0.473, 0.297, 0.487, 0.294, 0.159, 0, 0, 0, 24);
  for (const s of sides) {
    shape(
      m,
      violet,
      [
        [s * 0.398, 1.075, 0, 0.191],
        [s * 0.456, 1.238, 0, 0.144],
        [s * (elder ? 0.666 : 0.571), elder ? 1.623 : 1.468, 0, 0.003],
      ],
      true,
    );
    m.part(6);
    for (let k = 0; k < (elder ? 4 : 2); k++) {
      m.ell(
        k % 2 ? '#55329a' : violet,
        s * ((elder ? 0.869 : 0.69) - 0.026 * k),
        (elder ? 1.055 : 0.771) - k * 0.144,
        -0.02,
        0.143,
        elder ? 0.391 : 0.246,
        0.156,
        0,
        0,
        -s * (0.648 + k * 0.244),
      );
    }
    if (elder || s === 1)
      pinwheel(m, s * (elder ? 0.889 : 0.803), elder ? 0.93 : 0.739, 0.196, elder ? 0.209 : 0.175);
    m.part(0);
    const x = s * 0.268,
      z = skin(x, 0.902);
    m.ell('#e1c3ff', x, 0.902, z, 0.204, 0.207, 0.058);
    m.ell(gold, x, 0.902, z + 0.038, 0.149, 0.153, 0.047);
    m.ell(ink, x, 0.899, z + 0.076, 0.078, 0.093, 0.027);
    m.ell(ivory, x - 0.022, 0.943, z + 0.099, 0.026, 0.027, 0.013);
    if (elder) m.rod('#985728', [s * 0.157, 1.027, z + 0.084], [s * 0.393, 1.136, z + 0.066], 0.039);
    for (let i = 0; i < (elder ? 2 : 1); i++) {
      const y = 0.372 + i * 0.145;
      m.rod(violet, [0, y, 0.462], [s * 0.15, y + 0.11, 0.455], 0.029);
    }
  }
  m.rod('#f59720', [0, 0.843, 0.51], [0, 0.7, 0.561], 0.077, 0.009, 5);
  m.rod('#755639', [0, 1.316, 0], [0, 1.604, 0.027], 0.033);
  pinwheel(m, 0, 1.613, 0.045, 0.243);
  return m;
}

export function gull(captain: boolean) {
  const m = model(),
    feather = '#fff9ec',
    peach = '#ff9896';
  boots(m, '#e99523', 0.292, 0.785);
  m.ell(feather, 0, 0.661, 0, 0.591, 0.556, 0.471, 0, 0, 0, 26);
  for (const s of sides) {
    m.ell('#e9e8ef', s * 0.176, 0.658, -0.485, 0.194, 0.349, 0.121, -0.91, 0, -s * 0.33);
    m.part(5);
    for (let j = 0; j < 3; j++) {
      const x = s * (0.673 - j * 0.072),
        y = 0.606 - j * 0.068;
      m.ell('#3b3447', x, y, -0.019, 0.167, 0.391, 0.158, 0, 0, -s * 2.56);
      m.ell(
        j === 1 ? '#9997b6' : '#b8b7cc',
        x * 0.911,
        y + 0.124,
        0.036,
        0.155,
        0.306,
        0.151,
        0,
        0,
        -s * 2.56,
      );
      m.ell(ivory, x + s * 0.074, y - 0.185, 0.086, 0.036, 0.046, 0.026);
    }
    m.part(0);
    const ear = s * 0.473;
    shape(
      m,
      feather,
      [
        [s * 0.313, 1.306, 0, 0.236],
        [s * 0.383, 1.516, 0, 0.146],
        [ear, 1.826, 0, 0.014],
      ],
      true,
    );
    shape(
      m,
      peach,
      [
        [s * 0.345, 1.408, 0.148, 0.102, 0.048],
        [s * 0.401, 1.535, 0.138, 0.072, 0.049],
        [ear, 1.753, 0.038, 0.009, 0.01],
      ],
      true,
    );
    for (let i = 0; i < 3; i++)
      m.ell(
        feather,
        s * 0.514,
        1.268 - i * 0.111,
        0.113,
        0.172,
        0.083,
        0.129,
        0,
        0,
        -s * (0.322 + i * 0.206),
      );
  }
  const skin = body(m, feather, [0, 1.216, 0], [0.609, 0.45, 0.473], 0.846);
  for (const s of sides) {
    const x = s * 0.246,
      z = skin(x, 1.214);
    m.ell(ink, x, 1.214, z, 0.083, 0.111, 0.045);
    m.ell(ivory, x - 0.019, 1.262, z + 0.04, 0.025, 0.03, 0.016);
    m.ell(peach, s * 0.385, 1.084, skin(s * 0.385, 1.084), 0.072, 0.047, 0.033, 0, s * 0.53);
    if (captain)
      m.rod(ink, [x - s * 0.075, 1.281, z + 0.026], [x + s * 0.119, 1.343, z - 0.02], 0.033, 0.017);
  }
  m.ell('#ca4341', 0, 1.047, 0.532, 0.098, 0.069, 0.094);
  m.ell(ink, 0, 1.094, 0.538, 0.125, 0.042, 0.116);
  m.ell(gold, 0, 1.148, 0.545, 0.158, 0.079, 0.167);
  if (captain) {
    m.ell('#df393a', 0, 0.925, 0, 0.576, 0.088, 0.447);
    m.ell('#e7443b', 0.555, 0.896, 0.306, 0.206, 0.07, 0.081, 0, 0, -0.481);
    m.ell(navy, 0, 1.596, 0.048, 0.49, 0.195, 0.421);
    m.ell(ink, 0, 1.474, 0.316, 0.485, 0.046, 0.291);
    body(m, gold, [0, 1.566, 0.468], [0.117, 0.061, 0.023], 0.44);
  }
  return m;
}
