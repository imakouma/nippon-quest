import { model, type Model, type Vec } from './geometry';
import { shape, surface } from './heroShape';
import { body, boots, face, sides, ivory, gold, leaf, ink, sprout, blossom } from './aomoriParts';

const { cos, sin, PI } = Math;

function halo(m: Model, y: number, radius: number) {
  surface(
    m,
    gold,
    Array.from({ length: 9 }, (_, j) =>
      Array.from({ length: 32 }, (_, i): Vec => {
        const a = (i * PI) / 16,
          b = (j * PI) / 4,
          r = radius + 0.034 * cos(b);
        return [r * sin(a), y + 0.034 * sin(b) - 0.062 * cos(a), r * cos(a)];
      }),
    ),
  );
}

// The four pairs of short arms fan out around the mantle. The long pair curls up on either side.
function fireflySquid(galaxy: boolean) {
  const m = model(),
    blue = galaxy ? '#3046b1' : '#277ede',
    light = '#55e8ff';
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const t = (i * PI) / 4 + PI / 8,
        x = s * sin(t),
        z = cos(t);
      const reach = (galaxy ? 0.67 : 0.52) + 0.04 * cos(3 * t);
      m.part(z < 0 ? 11 : 12);
      shape(
        m,
        i % 2 ? blue : '#408ee6',
        [
          [0.28 * x, 0.61, 0.28 * z, 0.132],
          [0.32 * x, 0.36, 0.32 * z, 0.115],
          [reach * 0.76 * x, 0.191, 0.44 * z, 0.1],
          [reach * x, 0.108, 0.53 * z, 0.078],
        ],
        true,
        12,
      );
      m.ell(light, reach * x, 0.105, 0.53 * z, 0.1, 0.098, 0.104);
      m.part(0);
    }
    const tip = galaxy ? 1.04 : 0.81,
      h = galaxy ? 1.03 : 0.66;
    m.part(13);
    shape(
      m,
      blue,
      [
        [s * 0.34, 0.64, 0, 0.136],
        [s * 0.56, 0.45, 0.06, 0.12],
        [s * tip * 0.8, 0.43, 0.12, 0.089],
        [s * tip, 0.54, 0.115, 0.068],
        [s * tip, h, 0.14, 0.07],
      ],
      true,
      14,
    );
    m.ell(light, s * tip, h, 0.14, 0.098, 0.147, 0.098, 0, 0, -s * 0.3);
    m.ell(ivory, s * tip, h + 0.045, 0.224, 0.036, 0.053, 0.021);
    m.part(0);
    shape(m, '#52b4f6', [
      [s * 0.29, 1.02, -0.06, 0.13, 0.092],
      [s * 0.413, 1.11, -0.06, 0.245, 0.117],
      [s * 0.29, 1.38, -0.055, 0.217, 0.119],
      [s * 0.054, 1.642, 0, 0.058, 0.035],
    ]);
  }
  const skin = body(m, blue, [0, 0.93, 0], [0.513, 0.593, 0.465], 0.932);
  shape(m, blue, [
    [0, 1.13, 0, 0.465, 0.416],
    [0, 1.35, 0, 0.37, 0.316],
    [0, 1.604, 0, 0.15, 0.118],
    [0, 1.715, 0, 0.011],
  ]);
  face(m, skin, 0.846, 0.208, 1.12);
  for (let i = 0; i < (galaxy ? 26 : 12); i++) {
    const a = (i * PI) / 6,
      y = 1.14 + 0.089 * sin(2 * a) + (i >= 12 ? 0.164 : 0);
    const r = skin(0, y) + 0.006;
    m.ell(i % 3 === 0 ? ivory : light, 1.102 * r * sin(a), y, r * cos(a), 0.037, 0.038, 0.036, 0, 0, 0, 8);
  }
  halo(m, 1.86, galaxy ? 0.473 : 0.334);
  return m;
}

function goldButterfly(swallowtail: boolean) {
  const m = model(),
    bronze = '#814323',
    amber = '#eda220',
    cream = '#fff2a2';
  m.part(5);
  for (const s of sides) {
    if (swallowtail) {
      shape(
        m,
        bronze,
        [
          [s * 0.82, 0.055, -0.048, 0.012],
          [s * 0.775, 0.163, -0.055, 0.068],
          [s * 0.66, 0.366, -0.035, 0.059],
          [s * 0.61, 0.577, -0.042, 0.129],
        ],
        true,
      );
      m.ell(gold, s * 0.773, 0.154, 0.004, 0.049, 0.073, 0.045, 0, 0, s * 0.36);
    }
    for (const upper of [false, true]) {
      const a = s * (upper ? 0.715 : -0.581),
        x = s * (upper ? 0.627 : 0.552),
        y = upper ? 1.263 : 0.676;
      const w = upper ? (swallowtail ? 0.724 : 0.62) : 0.451,
        h = upper ? 0.351 : 0.304;
      m.ell(bronze, x, y, -0.072, w, h, 0.133, 0, 0, a);
      for (const f of sides) {
        m.ell(upper ? gold : amber, x, y, -0.072 + f * 0.053, w * 0.89, h * 0.85, 0.107, 0, 0, a);
        for (const j of [-1, 0, 1]) {
          const u = s * w * (j === 0 ? 0.55 : 0.294),
            v = j * h * 0.456;
          m.ell(
            j === 0 && swallowtail ? '#cd5933' : cream,
            x + u * cos(a) - v * sin(a),
            y + u * sin(a) + v * cos(a),
            -0.072 + f * 0.146,
            w * 0.182,
            h * 0.13,
            0.038,
            0,
            0,
            a + j * s * 0.275,
          );
        }
      }
    }
  }
  m.part(0);
  m.ell(bronze, 0, 0.635, 0, 0.232, 0.463, 0.224);
  for (const y of [0.443, 0.64, 0.819]) m.ell(gold, 0, y, 0.051, 0.217, 0.109, 0.198);
  for (const s of sides) {
    shape(
      m,
      bronze,
      [
        [s * 0.145, 1.31, 0.08, 0.037],
        [s * 0.213, 1.536, 0.08, 0.033],
        [s * 0.367, 1.674, 0.073, 0.029],
      ],
      true,
    );
    m.ell(gold, s * 0.365, 1.68, 0.08, 0.082, 0.094, 0.079);
    m.ell(bronze, s * 0.234, 0.773, 0.226, 0.085, 0.19, 0.086, 0, 0, -s * 0.51);
  }
  const skin = body(m, '#f3a32d', [0, 1.129, 0.174], [0.397, 0.355, 0.35]);
  face(m, skin, 1.164, 0.153, 0.8);
  halo(m, 1.932, swallowtail ? 0.42 : 0.305);
  return m;
}

function raptor(crest: boolean) {
  const m = model(),
    hide = crest ? '#b86d3b' : '#d8904c',
    sand = '#ffdda0',
    stripe = '#85442a';
  m.part(15);
  shape(
    m,
    hide,
    [
      [0, 0.49, -0.117, 0.287],
      [0.283, 0.429, -0.382, 0.225],
      [0.55, 0.416, -0.541, 0.161],
      [0.829, crest ? 0.601 : 0.524, -0.638, 0.122],
      [crest ? 1.245 : 0.976, crest ? 0.692 : 0.944, -0.664, 0.009],
    ],
    true,
  );
  m.part(0);
  m.ell(hide, 0, 0.637, 0, 0.403, 0.533, 0.408);
  m.ell(sand, 0, 0.604, 0.221, 0.328, 0.405, 0.23);
  for (const s of sides) {
    const step = crest ? 0.095 * s : 0;
    m.part(11);
    m.ell(hide, s * 0.332, 0.401, step, 0.238, 0.331, 0.258, -0.341);
    m.ell(hide, s * 0.372, 0.14, 0.127 + step, 0.218, 0.14, 0.294);
    for (const toe of [-1, 0, 1])
      m.ell(ivory, s * 0.372 + toe * 0.109, 0.098, 0.384 + step - 0.032 * Math.abs(toe), 0.067, 0.061, 0.104);
    m.part(0);
    const hand: Vec = [s * (crest ? 0.62 : 0.44), crest ? 0.654 : 0.587, crest ? 0.414 : 0.387];
    m.part(13);
    m.rod(hide, [s * 0.276, 0.845, 0.112], hand, 0.112, 0.079);
    m.part(14);
    m.ell(hide, ...hand, 0.115, 0.103, 0.113);
    for (const t of sides)
      m.rod(
        ivory,
        [hand[0] + t * 0.046, hand[1], hand[2] + 0.047],
        [hand[0] + t * 0.05, hand[1] - 0.057, hand[2] + 0.171],
        0.047,
        0.006,
      );
    m.part(0);
    for (const t of [0, 1, 2])
      m.ell(stripe, s * (0.503 - 0.016 * t), 1.351 - 0.097 * t, -0.095, 0.058, 0.043, 0.154, 0, s * 0.165);
  }
  if (crest) {
    m.part(7);
    for (const [y, z, r] of [
      [1.695, -0.013, 0.311],
      [1.608, -0.269, 0.279],
      [1.433, -0.425, 0.242],
    ] as const) {
      shape(
        m,
        leaf,
        [
          [0, y - 0.104, z, 0.098, 0.126],
          [0, y + 0.064, z - 0.011, 0.132, 0.14],
          [0, y + r, z - 0.19, 0.005],
        ],
        true,
      );
    }
    m.part(0);
  }
  const skin = body(m, hide, [0, 1.313, 0], [0.554, 0.464, 0.487], 0.823);
  face(m, skin, 1.38, 0.234, 1.015, crest ? 'stern' : 'smile');
  m.ell(sand, 0, 1.125, 0.42, 0.435, 0.206, 0.298);
  for (const s of sides) {
    m.ell(stripe, s * 0.109, 1.224, 0.669, 0.034, 0.026, 0.023);
    m.rod(ink, [0, 1.062, 0.714], [s * 0.236, 1.09, 0.673], 0.014);
    m.rod(ivory, [s * 0.178, 1.09, 0.688], [s * 0.171, 1.001, 0.667], 0.041, 0.005);
  }
  return m;
}

function persimmon(tree: boolean) {
  const m = model(),
    fruit = tree ? '#e9581b' : '#fc7821',
    stem = '#754025';
  boots(m, stem, 0.343, 1.097);
  const skin = body(m, fruit, [0, 0.794, 0], [0.795, 0.64, 0.715], 0.83);
  face(m, skin, 0.819, 0.295, 1.267, tree ? 'stern' : 'smile');
  for (const s of sides) {
    m.part(13);
    m.ell(fruit, s * 0.791, 0.653, 0.111, 0.158, 0.239, 0.171, 0, 0, s * (tree ? -0.69 : 0.53));
    m.part(0);
    m.ell('#ffb44e', s * 0.394, 1.185, skin(0.394, 1.185), 0.074, 0.034, 0.033, 0, 0, -s * 0.36);
    m.part(7);
    for (const z of sides) {
      shape(
        m,
        z === 1 ? leaf : '#338147',
        [
          [0, 1.429, 0, 0.062, 0.046],
          [s * 0.173, 1.423, z * 0.132, 0.192, 0.123],
          [s * 0.377, 1.372, z * 0.283, 0.17, 0.126],
          [s * (tree ? 0.627 : 0.55), tree ? 1.585 : 1.225, z * 0.398, 0.008, 0.008],
        ],
        true,
      );
    }
    m.part(0);
  }
  m.part(7);
  m.rod(stem, [0, 1.354, 0], [-0.03, tree ? 1.732 : 1.567, 0], 0.088, 0.068);
  sprout(m, 0, 1.474, 0, tree ? 1.18 : 0.911);
  if (tree) {
    for (const s of sides) {
      const x = s * 0.496,
        y = 1.835 + s * 0.067;
      m.rod(stem, [-0.03, 1.642, 0], [x, y, -0.052], 0.066, 0.041);
      sprout(m, x, y, -0.06, s * 0.544);
      m.ell('#ff8e23', x, y - 0.121, -0.043, 0.148, 0.132, 0.139);
      m.ell(leaf, x, y - 0.012, -0.043, 0.131, 0.044, 0.109);
    }
  }
  m.part(0);
  return m;
}

function flower(daffodil: boolean, evolved: boolean) {
  const m = model(),
    y = 1.198,
    green = '#379052';
  boots(m, green, 0.184, 0.836);
  m.ell(leaf, 0, 0.462, 0, 0.204, 0.37, 0.191);
  for (const s of sides) {
    if (daffodil) {
      shape(
        m,
        green,
        [
          [s * 0.059, 0.212, 0, 0.071],
          [s * 0.294, 0.348, 0, 0.116, 0.077],
          [s * 0.524, 0.62, -0.013, 0.096, 0.046],
          [s * 0.63, 0.899, -0.054, 0.007],
        ],
        true,
      );
      if (evolved) blossom(m, s * 0.623, 0.698, 0.063, 0.149);
    } else if (evolved) {
      shape(
        m,
        leaf,
        [
          [s * 0.074, 0.324, 0, 0.041],
          [s * 0.452, 0.52, 0, 0.143, 0.076],
          [s * 0.471, 0.401, 0, 0.097, 0.07],
          [s * 0.816, 0.643, 0, 0.004],
        ],
        true,
      );
      m.rod(gold, [s * 0.661, 0.388, 0.105], [s * 0.827, 0.464, 0.124], 0.031, 0.012);
    } else sprout(m, s * 0.124, 0.265, 0, s * 1.057);
  }
  const n = daffodil ? 6 : 12;
  for (let i = 0; i < n; i++) {
    const a = (2 * PI * i) / n;
    m.ell(
      daffodil ? (evolved ? '#c5edff' : ivory) : '#ffbf17',
      0.464 * sin(a),
      y + 0.464 * cos(a),
      -0.012,
      daffodil ? 0.232 : 0.128,
      0.312,
      0.132,
      0,
      0,
      -a,
    );
    if (evolved) {
      const b = a + (daffodil ? 0 : PI / n);
      m.ell(
        daffodil ? '#ffffff' : '#ffe957',
        0.417 * sin(b),
        y + 0.417 * cos(b),
        0.102,
        daffodil ? 0.18 : 0.106,
        0.246,
        0.093,
        0,
        0,
        -b,
      );
    }
  }
  const width = daffodil ? 0.344 : 0.413;
  if (daffodil) m.ell('#ed9322', 0, y, 0.175, 0.393, 0.393, 0.224);
  const skin = body(
    m,
    daffodil ? '#ffdb48' : '#ffac22',
    [0, y, daffodil ? 0.263 : 0.164],
    [width, width, 0.277],
  );
  face(m, skin, y + 0.03, 0.153, daffodil ? 0.748 : 0.864);
  if (!daffodil) {
    halo(m, 2.054, evolved ? 0.368 : 0.25);
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        const x = s * (0.846 - 0.062 * i),
          h = 1.367 + 0.17 * i;
        m.ell(i === 0 ? ivory : gold, x, h, 0, 0.042, 0.048, 0.043);
      }
    }
  }
  return m;
}

export function westCentral(id: string): Model | undefined {
  switch (id) {
    case 'toyama-pikka-ika':
      return fireflySquid(false);
    case 'toyama-ginga-ika':
      return fireflySquid(true);
    case 'ishikawa-kinpaku-cho':
      return goldButterfly(false);
    case 'ishikawa-kinran-ageha':
      return goldButterfly(true);
    case 'fukui-raputorun':
      return raptor(false);
    case 'fukui-fukui-raptor':
      return raptor(true);
    case 'fukui-suisenko':
      return flower(true, false);
    case 'fukui-yuki-no-suisen':
      return flower(true, true);
    case 'gifu-fuyugakid':
      return persimmon(false);
    case 'gifu-kakinoki-don':
      return persimmon(true);
    case 'aichi-denkikun':
      return flower(false, false);
    case 'aichi-denkou-giku':
      return flower(false, true);
    default:
      return undefined;
  }
}
