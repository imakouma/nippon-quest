import { NQ as p } from '../palette';
import { body, boots, face, sides, sprout } from './aomoriParts';
import { model, type Model, type Vec } from './geometry';
import { shape, surface } from './heroShape';

// The Osaka and Akashi octopuses share curled arms, including the exposed suckers.
function tentacle(m: Model, s: number, y: number, c: string) {
  m.part(13);
  shape(
    m,
    c,
    [
      [s * 0.38, y, 0, 0.14],
      [s * 0.68, y + 0.07, 0.08, 0.11],
      [s * 0.85, y + 0.25, 0.14, 0.088],
      [s * 0.91, y + 0.47, 0.18, 0.073],
      [s * 0.83, y + 0.59, 0.2, 0.066],
      [s * 0.74, y + 0.57, 0.19, 0.055],
      [s * 0.71, y + 0.48, 0.17, 0.004],
    ],
    true,
    12,
  );
  for (const [x, h, z] of [
    [0.68, 0.08, 0.17],
    [0.8, 0.2, 0.21],
    [0.88, 0.34, 0.24],
  ] as const)
    m.ell(p.blush, s * x, y + h, z, 0.046, 0.05, 0.026);
  m.part(0);
}

function takoyaki(captain: boolean) {
  const m = model();
  const y = captain ? 0.94 : 0.69;
  const skin = body(m, p.tan, [0, y, 0], [0.72, 0.69, 0.68]);
  face(m, skin, y + 0.002, 0.254, 1.14, captain ? 'stern' : 'smile');
  if (!captain) {
    m.ell(p.ink, 0, y - 0.209, 0.672, 0.109, 0.115, 0.033);
    m.ell(p.red, 0, y - 0.244, 0.698, 0.075, 0.055, 0.014);
  }
  tentacle(m, -1, y - 0.36, p.red);
  // Drape the sauce over the top of the ball with an irregular scalloped edge.
  const cap = (a: number, t: number): Vec => [
    0.733 * Math.cos(t) * Math.sin(a),
    y + 0.702 * Math.sin(t),
    0.693 * Math.cos(t) * Math.cos(a),
  ];
  surface(
    m,
    p.bark,
    Array.from({ length: 9 }, (_, i) =>
      Array.from({ length: 48 }, (_, j) => {
        const a = (Math.PI * j) / 24;
        return cap(
          a,
          (1.57 * i) / 8 + (1 - i / 8) * (0.44 - 0.09 * Math.cos(5 * a) + 0.057 * Math.sin(8 * a)),
        );
      }),
    ),
  );
  for (let i = 0; i < 48; i++) {
    const a = (Math.PI * i) / 24;
    const b = (Math.PI * (i + 1)) / 24;
    m.rod(
      p.paper,
      cap(a, 0.79 + 0.106 * Math.sin(8 * a)),
      cap(b, 0.79 + 0.106 * Math.sin(8 * b)),
      0.025,
      0.025,
      7,
    );
    if (i % 3 === 1) m.ell(p.leaf, ...cap(a, i % 2 ? 1.06 : 0.615), 0.045, 0.023, 0.037, 0, a, a * 3, 8);
  }
  for (const s of [-1, 0, 1]) {
    const x = s * 0.313,
      h = y + (s ? 0.556 : 0.665);
    shape(
      m,
      p.apricot,
      [
        [x, h, 0, 0.064],
        [x + 0.03, h + 0.12, 0.015, 0.116, 0.058],
        [x - 0.04, h + 0.25, 0.03, 0.059, 0.039],
        [x + 0.018, h + 0.411, 0.048, 0.002],
      ],
      false,
      12,
    );
    m.ell(p.cream, x + 0.003, h + 0.133, 0.063, 0.042, 0.089, 0.022, 0, 0, 0.35);
  }
  if (captain) {
    shape(m, p.sand, [
      [0, 0, 0, 0.65, 0.39],
      [0, 0.11, 0, 0.79, 0.49],
      [0, 0.43, 0, 1.01, 0.68],
      [0, 0.46, 0, 1.02, 0.68],
      [0, 0.39, 0, 0.38],
    ]);
    for (const h of [0.18, 0.426])
      m.ell(p.tan, 0, h, 0, 0.732 + h * 0.74, 0.045, 0.432 + h * 0.654, 0, 0, 0, 24);
    m.rod(p.beige, [0.641, 0.32, -0.06], [0.641, 2.019, -0.06], 0.032);
    m.face(p.red, [0.65, 1.737, -0.061], [0.978, 1.984, 0.017], [0.65, 2.01, -0.061]);
    m.ell(p.gold, 0.641, 2.018, -0.06, 0.048, 0.048, 0.048);
  } else m.rod(p.beige, [0.32, 1.006, -0.16], [0.833, 1.821, -0.16], 0.02, 0.037);
  return m;
}

function deer(radiant: boolean) {
  const m = model();
  const antler = radiant ? p.yellow : p.brown;
  if (radiant) {
    // The second form frames the gold antlers in a fan of alternating rays.
    for (let i = -7; i <= 7; i++) {
      const a = i * 0.26;
      const r = i % 2 ? 0.856 : 0.981;
      const ray = (t: number): Vec => [t * Math.sin(a), 0.984 + t * Math.cos(a), -0.195];
      m.rod(i % 2 ? p.white : p.cream, ray(0.324), ray(r), 0.067, 0.003, 5);
    }
  }
  m.ell(p.tan, 0, 0.59, -0.16, 0.45, 0.4, 0.612, 0, 0, 0, 24);
  m.ell(p.paper, 0, 0.62, 0.27, 0.297, 0.38, 0.172);
  m.part(15);
  m.ell(p.paper, 0, 0.792, -0.721, 0.101, 0.213, 0.117, -0.65);
  m.part(0);
  for (const s of sides) {
    for (const z of [-0.49, 0.193]) {
      const x = s * (z < 0 ? 0.344 : 0.25);
      m.part(z < 0 ? 11 : 12);
      m.rod(p.tan, [x, 0.061, z], [0.84 * x, 0.546, z], 0.071, 0.13);
      m.ell(p.bark, x, 0.071, z + 0.025, 0.095, 0.071, 0.117);
      m.part(0);
    }
    for (let i = 0; i < 5; i++) {
      const z = -0.441 + i * 0.125,
        h = i % 2 ? 0.684 : 0.595;
      const x = 0.45 * Math.sqrt(1 - ((z + 0.16) / 0.612) ** 2 - ((h - 0.59) / 0.4) ** 2);
      m.ell(p.paper, s * x, h, z, 0.019, 0.043, 0.038);
    }
    m.part(1);
    m.ell(p.tan, s * 0.474, 1.269, 0.248, 0.134, 0.238, 0.088, 0, 0, -s * 1.02);
    m.ell(p.beige, s * 0.493, 1.286, 0.309, 0.07, 0.164, 0.04, 0, 0, -s * 1.02);
    shape(
      m,
      antler,
      [
        [s * 0.219, 1.247, 0.174, 0.078],
        [s * 0.307, 1.49, 0.12, 0.076],
        [s * 0.519, 1.573, 0.084, 0.071],
        [s * 0.755, 1.612, 0.06, 0.055],
        [s * 0.875, 1.805, 0.025, 0.009],
      ],
      true,
    );
    for (const [x, y, dx] of [
      [0.36, 1.51, -0.043],
      [0.606, 1.58, 0.019],
      [0.791, 1.653, 0.125],
    ] as const) {
      const mid: Vec = [s * (x + dx), y + 0.179, 0.078];
      m.rod(antler, [s * x, y, 0.086], mid, 0.054, 0.039);
      m.rod(radiant ? p.cream : p.gold, mid, [s * (x + dx * 1.41), y + 0.317, 0.09], 0.042, 0.004);
    }
    m.part(0);
    // A collar of folded red and gold maple leaves.
    for (let i = 0; i < 3; i++) {
      const x = s * (0.09 + 0.157 * i),
        h = 0.762 + 0.044 * i;
      for (const l of [-1, 0, 1])
        m.ell(
          i === 1 ? p.orange : p.red,
          x + 0.053 * l,
          h,
          0.503 - 0.062 * i,
          0.045,
          l ? 0.109 : 0.148,
          0.042,
          0,
          0,
          0.55 * l + s * 0.34,
          10,
        );
    }
  }
  m.part(1);
  const skin = body(m, p.tan, [0, 1.13, 0.311], [0.454, 0.372, 0.364], 0.859);
  face(m, skin, 1.157, 0.193, 0.868, 'stern');
  m.ell(p.paper, 0, 0.975, 0.62, 0.233, 0.146, 0.158);
  m.ell(p.ink, 0, 1.033, 0.76, 0.094, 0.057, 0.059);
  for (const s of sides) m.rod(p.bark, [0, 0.925, 0.774], [0.075 * s, 0.948, 0.765], 0.012);
  m.rod(p.gold, [0, 1.433, 0.331], [0, 1.562, 0.331], 0.154, 0.183, 16);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    m.rod(
      p.gold,
      [0.11 * Math.sin(a), 1.545, 0.331 + 0.11 * Math.cos(a)],
      [0.205 * Math.sin(a), 1.712, 0.331 + 0.205 * Math.cos(a)],
      0.084,
      0.008,
      6,
    );
  }
  m.ell(p.red, 0, 1.521, 0.498, 0.05, 0.065, 0.032);
  m.part(0);
  return m;
}

function octopus() {
  const m = model();
  shape(m, p.brown, [
    [0, 0, 0, 0.375],
    [0, 0.089, 0, 0.531],
    [0, 0.303, 0, 0.673],
    [0, 0.533, 0, 0.665],
    [0, 0.79, 0, 0.52],
    [0, 0.884, 0, 0.55],
  ]);
  m.rod(p.bark, [0, 0.338, 0], [0, 0.416, 0], 0.68, 0.686, 26);
  m.rod(p.tan, [0, 0.804, 0], [0, 0.94, 0], 0.634, 0.643, 28);
  m.rod(p.bark, [0, 0.936, 0], [0, 0.952, 0], 0.588, 0.588, 28);
  const skin = body(m, p.vermilion, [0, 1.333, 0], [0.576, 0.555, 0.533], 0.88);
  face(m, skin, 1.321, 0.228, 1.027);
  m.rod(p.brick, [0, 1.119, 0.47], [0, 1.119, 0.69], 0.1, 0.136, 18);
  m.ell(p.ink, 0, 1.119, 0.69, 0.081, 0.084, 0.017);
  for (const s of sides) {
    tentacle(m, s, 0.952, p.vermilion);
    m.ell(p.paper, -0.552, 1.611 + s * 0.086, -0.027, 0.156, 0.068, 0.071, 0, 0, -s * 0.588);
  }
  m.rod(p.cloud, [0, 1.526, 0], [0, 1.617, 0], 0.58, 0.546, 28);
  m.rod(p.white, [0, 1.579, 0], [0, 1.669, 0], 0.566, 0.511, 28);
  return m;
}

function tea() {
  const m = model();
  boots(m, p.green, 0.292, 0.898);
  const skin = body(m, p.leaf, [0, 0.802, 0], [0.661, 0.681, 0.53], 0.787);
  m.ell(p.lime, 0, 0.501, 0.39, 0.389, 0.312, 0.109, 0.305);
  face(m, skin, 0.989, 0.244, 1.046);
  m.part(7);
  m.ell(p.lime, 0, 1.637, 0, 0.088, 0.258, 0.061, -0.139);
  m.part(0);
  for (const s of sides) {
    m.part(7);
    sprout(m, 0, 1.433, 0, s * 1.211);
    m.part(13);
    m.ell(p.green, s * 0.613, 0.69, 0.132, 0.165, 0.287, 0.141, 0, 0, s * 0.471);
    m.part(0);
  }
  {
    let from: Vec = [-0.616, 1.022, 0.257];
    for (let i = 1; i <= 12; i++) {
      const x = -0.616 + 0.086 * i,
        y = 1.022 - 0.064 * i;
      const to: Vec = [
        x,
        y,
        Math.max(
          skin(x, y),
          0.39 + 0.116 * Math.sqrt(Math.max(0, 1 - (x / 0.389) ** 2 - ((y - 0.501) / 0.312) ** 2)),
        ) + 0.019,
      ];
      m.rod(p.red, from, to, 0.054);
      from = to;
    }
  }
  const straw = p.tan;
  m.part(17);
  m.rod(straw, [0.71, 0.433, 0.36], [0.71, 0.841, 0.36], 0.167, 0.228, 16);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    m.rod(
      p.brown,
      [0.71 + 0.167 * Math.sin(a), 0.44, 0.36 + 0.167 * Math.cos(a)],
      [0.71 + 0.226 * Math.sin(a), 0.839, 0.36 + 0.226 * Math.cos(a)],
      0.014,
    );
  }
  for (const h of [0.48, 0.602, 0.724, 0.836])
    m.rod(straw, [0.71, h - 0.02, 0.36], [0.71, h + 0.02, 0.36], 0.125 + h * 0.15, 0.131 + h * 0.15, 18);
  for (const s of sides) sprout(m, 0.71, 0.813, 0.36, s * 0.53);
  m.part(0);
  return m;
}

function sushi() {
  const m = model();
  boots(m, p.green, 0.333, 0.855);
  const skin = body(m, p.leaf, [0, 0.757, 0], [0.727, 0.618, 0.524], 0.418);
  face(m, skin, 0.986, 0.248, 1.045);
  body(m, p.paper, [0, 1.418, 0], [0.648, 0.188, 0.437], 0.48);
  body(m, p.apricot, [0, 1.594, 0], [0.668, 0.086, 0.463], 0.467);
  for (let i = -2; i <= 2; i++)
    m.rod(p.beige, [i * 0.221 - 0.076, 1.686, -0.355], [i * 0.221 + 0.076, 1.686, 0.355], 0.015);
  m.rod(p.lime, [0, 0.226, 0.501], [0, 0.677, 0.538], 0.023);
  for (const s of sides) {
    shape(m, p.green, [
      [0.564 * s, 1.052, 0, 0.118, 0.403],
      [0.691 * s, 1.412, 0, 0.101, 0.421],
      [0.756 * s, 1.612, 0, 0.073, 0.299],
      [0.948 * s, 1.836, 0, 0.004, 0.009],
    ]);
    for (let i = 0; i < 3; i++)
      m.rod(p.lime, [0, 0.288 + i * 0.157, 0.526], [s * 0.325, 0.434 + i * 0.157, 0.525], 0.024, 0.01);
  }
  return m;
}

function ninja(elder: boolean) {
  const m = model();
  boots(m, p.indigo, 0.245, 0.867);
  body(m, p.violet, [0, 0.483, 0], [0.449, 0.398, 0.307], 0.743);
  m.rod(p.indigo, [0, 0.368, 0], [0, 0.483, 0], 0.445, 0.465, 18);
  body(m, p.violet, [0, 1.092, 0], [0.571, 0.492, 0.452], 0.776);
  body(m, p.skinLight, [0, 1.123, 0.349], [0.409, 0.213, 0.132], 0.576);
  if (elder) {
    m.ell(p.red, 0, 0.715, 0, 0.576, 0.103, 0.436);
    for (const s of sides)
      shape(
        m,
        p.red,
        [
          [0.276, 0.689, -0.18, 0.096],
          [0.614, 0.855, -0.158, 0.126, 0.057],
          [0.833, 1.12 + s * 0.142, -0.145, 0.097, 0.054],
          [0.981, 1.32 + s * 0.18, -0.166, 0.004],
        ],
        true,
      );
  }
  for (const s of sides) {
    shape(
      m,
      p.violet,
      [
        [s * 0.24, 1.431, 0, 0.098],
        [s * 0.321, 1.609, 0, 0.131, 0.114],
        [s * (elder ? 0.536 : 0.431), elder ? 2.021 : 1.891, -0.05, 0.003],
      ],
      true,
    );
    m.ell(p.gold, s * 0.211, 1.13, 0.477, 0.085, 0.107, 0.034);
    m.ell(p.ink, s * 0.191, 1.119, 0.505, 0.044, 0.079, 0.026);
    m.ell(p.white, s * 0.187, 1.153, 0.53, 0.018, 0.023, 0.009);
    if (elder) m.rod(p.ink, [s * 0.096, 1.187, 0.515], [s * 0.319, 1.256, 0.461], 0.031, 0.02);
    else m.ell(p.blush, s * 0.313, 1.021, 0.46, 0.055, 0.03, 0.019);
    m.part(18);
    m.ell(p.violet, s * 0.377, 0.62, 0.283, 0.148, 0.262, 0.14, -0.514, 0, -s * 0.717);
    m.ell(p.skinLight, s * 0.181, 0.675, 0.458, 0.107, 0.118, 0.109);
    m.rod(p.brown, [s * 0.581, 0.828, 0.494], [s * 0.676, 0.828, 0.494], 0.118, 0.128, 12);
    m.part(0);
  }
  m.part(18);
  m.rod(p.paper, [-0.591, 0.828, 0.494], [0.591, 0.828, 0.494], 0.093, 0.093, 16);
  m.rod(p.red, [-0.046, 0.828, 0.494], [0.046, 0.828, 0.494], 0.101, 0.101, 16);
  m.part(0);
  return m;
}

export function westKinki(id: string): Model | undefined {
  switch (id) {
    case 'osaka-hafuhafu-yaki':
      return takoyaki(false);
    case 'osaka-takoyaki-sencho':
      return takoyaki(true);
    case 'nara-boss-shika-daio':
      return deer(false);
    case 'nara-boss-shika-daio.p0':
      return deer(true);
    case 'nara-happazushi':
      return sushi();
    case 'hyogo-takotsubon':
      return octopus();
    case 'kyoto-chatsumin':
      return tea();
    case 'mie-iganin':
      return ninja(false);
    case 'mie-iga-jonin':
      return ninja(true);
    default:
      return undefined;
  }
}
