import { NQ } from '../palette';
import { body, face, sides, sprout } from './aomoriParts';
import { model, type Model, type Vec } from './geometry';
import { shape, surface, turnFrom } from './heroShape';

const { sin, cos, PI } = Math;
const tau = PI * 2;

/** Closed ring around the vertical axis, used for the halo and the hoops of the bath. */
function hoop(m: Model, color: string, y: number, radius: number, thickness: number) {
  surface(
    m,
    color,
    Array.from({ length: 9 }, (_, j) =>
      Array.from({ length: 28 }, (_, i): Vec => {
        const a = (tau * i) / 28,
          b = (tau * j) / 8,
          r = radius + thickness * cos(b);
        return [r * sin(a), y + thickness * sin(b), r * cos(a)];
      }),
    ),
  );
}

function crown(m: Model, tall: boolean) {
  // The three rosettes spread out near the rind and fold upright at the centre.
  for (const [count, reach, rise, width, color] of [
    [7, 0.63, 0.115, 0.122, NQ.leaf],
    [6, 0.49, 0.49, 0.108, NQ.green],
    [4, 0.17, 0.76, 0.084, NQ.green],
  ] as const) {
    for (let i = 0; i < count; i++) {
      const start = m.vertices.length;
      const length = rise * (tall ? 1.05 : 1) * (i % 2 ? 0.92 : 1);
      shape(
        m,
        color,
        [
          [0, 1.135, 0, width * 0.44, 0.04],
          [reach * 0.28, 1.19 + length * 0.25, 0, width, 0.055],
          [reach * 0.65, 1.185 + length * 0.65, 0, width * 0.75, 0.043],
          [reach, 1.17 + length, 0, 0.003, 0.005],
        ],
        true,
        10,
      );
      turnFrom(m, start, (tau * (i + 0.25)) / count);
    }
  }
}

function pineapple(golden: boolean) {
  const m = model();
  const w = golden ? 0.71 : 0.635,
    h = 0.643,
    d = w * 0.935;
  const skin = body(m, golden ? NQ.gold : NQ.orange, [0, h, 0], [w, h, d]);
  // Trace both families of rhombi on the fruit. Leave a clear patch around the eyes.
  function point(row: number, col: number): Vec {
    const latitude = (row - 5) * 0.26,
      a = (tau * col) / 16;
    return [w * cos(latitude) * sin(a), h + h * sin(latitude), d * cos(latitude) * cos(a)];
  }
  for (let row = 0; row < 10; row++) {
    for (let i = 0; i < 16; i++) {
      const col = i + (row % 2) * 0.5;
      const start = point(row, col);
      for (const s of sides) {
        const end = point(row + 1, col + s * 0.5);
        if (row >= 3 && row <= 6 && start[2] > 0 && Math.abs(start[0] + end[0]) < 0.96) continue;
        m.rod(golden ? NQ.orange : NQ.amber, start, end, 0.014, 0.014, 5);
      }
    }
  }
  m.part(7);
  crown(m, golden);
  m.part(0);
  face(m, skin, 0.748, 0.296, 0.86, golden ? 'stern' : 'smile');
  for (const s of sides) {
    const x = s * w * 0.57;
    m.ell(NQ.cream, x, 1.006, skin(x, 1.006), 0.042, 0.092, 0.024, -0.64, s * 0.62, s * 0.58);
    if (!golden) continue;
    for (const [y, size] of [
      [1.5 + s * 0.08, 0.099],
      [0.31 - s * 0.067, 0.064],
    ] as const) {
      const centre: Vec = [s * 0.816, y, -0.019];
      for (const k of sides) {
        m.rod(NQ.cream, centre, [centre[0], y + k * size, 0], size * 0.32, 0.002, 5);
        m.rod(NQ.gold, centre, [centre[0] + k * size * 0.78, y, 0], size * 0.26, 0.002, 5);
      }
    }
  }
  return m;
}

function bitterMelon(armored: boolean) {
  const m = model();
  const w = armored ? 0.628 : 0.565,
    h = 0.792;
  const skin = body(m, NQ.green, [0, h, 0], [w, h, w]);
  // Stagger the lobes in each longitudinal ridge. Taper them towards the stem.
  for (let i = 0; i < 13; i++) {
    const a = (tau * i) / 13;
    for (let j = -4; j <= 4; j++) {
      const b = (j + (i % 2) * 0.43) * 0.272;
      const y = h + h * sin(b),
        r = w * cos(b);
      if (cos(a) > 0.48 && y > 0.49 && y < 1.17) continue;
      if (armored && y > 0.38 && y < 0.636) continue;
      const size = (0.066 + 0.017 * sin(i * 11 + j * 7)) * cos(b);
      m.ell(
        (j + i) % 3 ? NQ.leaf : NQ.lime,
        r * sin(a),
        y,
        r * cos(a),
        size,
        size * 1.32,
        size * 0.74,
        0,
        a,
        0,
        8,
      );
    }
  }
  face(m, skin, 0.913, 0.29, 0.845, armored ? 'stern' : 'smile');
  m.part(7);
  m.rod(NQ.brown, [0, 1.515, 0], [0, 1.797, 0], 0.064, 0.05);
  for (const s of sides) sprout(m, 0, 1.667, 0, s * (armored ? 1.02 : 0.81));
  m.part(0);
  if (armored) {
    hoop(m, NQ.forest, 0.432, w * 0.906, 0.052);
    hoop(m, NQ.sand, 0.515, w * 0.954, 0.042);
    shape(
      m,
      NQ.sand,
      [
        [0.51, 0.75, 0.088, 0.039],
        [0.89, 1.056, 0.112, 0.033],
        [0.962, 1.424, 0.115, 0.029],
        [0.818, 1.71, 0.118, 0.023],
        [0.6, 1.792, 0.114, 0.014],
        [0.54, 1.703, 0.114, 0.003],
      ],
      true,
      10,
    );
  }
  return m;
}

function watermelon() {
  const m = model();
  const skin = body(m, NQ.leaf, [0, 0.94, 0], [0.936, 0.787, 0.833]);
  // Irregular meridians of the watermelon, continuing onto the underside.
  for (let i = 0; i < 10; i++) {
    const path = (row: number, side: number): Vec => {
      const b = (row - 14) * 0.108;
      const a = (tau * i) / 10 + 0.026 * sin(row * 1.975 + i) + side * (0.046 + 0.015 * cos(row * 1.756));
      return [0.947 * cos(b) * sin(a), 0.94 + 0.795 * sin(b), 0.845 * cos(b) * cos(a)];
    };
    for (let j = 0; j < 28; j++) {
      if ((i === 0 || i === 1 || i === 9) && j >= 10 && j <= 16) continue;
      m.face(NQ.green, path(j, -1), path(j, 1), path(j + 1, 1), path(j + 1, -1));
    }
  }
  m.part(7);
  m.rod(NQ.bark, [0, 1.692, 0], [0.038, 1.928, -0.017], 0.061, 0.048);
  m.part(0);
  for (const s of sides) {
    m.part(7);
    m.ell(NQ.lime, s * 0.143, 1.78, 0.016, 0.172, 0.081, 0.105, 0, 0, s * 0.43);
    m.part(11);
    m.ell(NQ.green, s * 0.347, 0.158, 0.067, 0.151, 0.163, 0.204);
    m.part(0);
  }
  face(m, skin, 1.003, 0.315, 1.03);
  return m;
}

function castella() {
  const m = model();
  const skin = body(m, NQ.yellow, [0, 0.963, 0], [0.88, 0.698, 0.502], 0.214);
  for (const y of [0.282, 1.61]) body(m, NQ.amber, [0, y, 0], [0.887, 0.086, 0.508], 0.248);
  m.part(11);
  for (const s of sides) m.ell(NQ.tan, s * 0.529, 0.117, 0.021, 0.14, 0.151, 0.207);
  m.part(0);
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 0.172;
    body(m, NQ.paper, [x, 0.223, 0.495], [0.054, 0.034, 0.02], 0.4);
    const y = (i % 2 ? 0.46 : 1.325) + 0.126 * sin(i * 5);
    m.ell(NQ.cream, x, y, skin(x, y), 0.036, 0.028, 0.016, 0, 0, 0, 8);
  }
  face(m, skin, 1.016, 0.345, 1.052);
  hoop(m, NQ.gold, 1.886, 0.422, 0.045);
  return m;
}

function shiitake() {
  const m = model();
  const skin = body(m, NQ.beige, [0, 0.655, 0], [0.536, 0.586, 0.458], 0.536);
  m.part(11);
  for (const s of sides) {
    m.ell(NQ.brown, s * 0.342, 0.106, 0.036, 0.296, 0.12, 0.316);
    m.ell(NQ.tan, s * 0.492, 0.189, 0.038, 0.163, 0.06, 0.228);
  }
  m.part(0);
  face(m, skin, 0.794, 0.275, 0.88, 'calm');
  m.ell(NQ.tan, 0, 1.21, 0, 0.729, 0.158, 0.727);
  for (let i = 0; i < 22; i++) {
    const a = (tau * i) / 22;
    m.ell(NQ.sand, 0.576 * sin(a), 1.174, 0.576 * cos(a), 0.046, 0.089, 0.17, 0, a, 0, 8);
  }
  shape(m, NQ.brown, [
    [0, 1.172, 0, 0.006],
    [0, 1.197, 0, 0.685],
    [0, 1.255, 0, 0.786],
    [0, 1.376, 0, 0.803],
    [0, 1.577, 0, 0.709],
    [0, 1.74, 0, 0.541],
    [0, 1.846, 0, 0.33],
    [0, 1.905, 0, 0.005],
  ]);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      upper = i % 2 === 1;
    const radius = upper ? 0.444 : 0.729;
    m.ell(
      NQ.beige,
      radius * sin(a),
      upper ? 1.791 : 1.517,
      radius * cos(a),
      0.065,
      0.097,
      0.024,
      upper ? -0.99 : -0.44,
      a,
      0.12,
      12,
    );
  }
  return m;
}

function hotSpring() {
  const m = model();
  m.rod(NQ.tan, [0, 0, 0], [0, 0.635, 0], 0.743, 0.922, 28);
  for (let i = 0; i < 22; i++) {
    const a = (tau * i) / 22;
    m.rod(
      NQ.brown,
      [0.74 * sin(a), 0.014, 0.74 * cos(a)],
      [0.909 * sin(a), 0.605, 0.909 * cos(a)],
      0.019,
      0.018,
      5,
    );
  }
  for (const y of [0.095, 0.315, 0.544]) hoop(m, NQ.bark, y, 0.755 + 0.283 * y, 0.033);
  m.ell(NQ.sky, 0, 0.635, 0, 0.916, 0.069, 0.916, 0, 0, 0, 28);
  const skin = body(m, NQ.apricot, [0, 0.87, 0], [0.691, 0.537, 0.686]);
  face(m, skin, 1.018, 0.282, 0.83);
  body(m, NQ.white, [0, 1.395, 0], [0.383, 0.082, 0.264], 0.352);
  body(m, NQ.sky, [0, 1.384, 0.257], [0.352, 0.017, 0.014], 0.462);
  for (const j of [-1, 0, 1]) {
    const x = j * 0.345,
      y = j ? 1.807 : 1.947;
    shape(
      m,
      NQ.white,
      [
        [x, 1.492, 0, 0.007],
        [x + 0.045, 1.56, 0, 0.028],
        [x - 0.044, y - 0.145, 0, 0.03],
        [x - 0.044, y - 0.076, 0, 0.019],
        [x + 0.007, y, 0, 0.002],
      ],
      true,
      8,
    );
  }
  return m;
}

export function westIslands(id: string): Model | undefined {
  switch (id) {
    case 'okinawa-painapon':
      return pineapple(false);
    case 'okinawa-ougon-pine':
      return pineapple(true);
    case 'okinawa-goyamaru':
      return bitterMelon(false);
    case 'okinawa-goya-musha':
      return bitterMelon(true);
    case 'kumamoto-shimadama':
      return watermelon();
    case 'nagasaki-fuwatera':
      return castella();
    case 'oita-shiitaken':
      return shiitake();
    case 'oita-yukemurin':
      return hotSpring();
    default:
      return undefined;
  }
}
