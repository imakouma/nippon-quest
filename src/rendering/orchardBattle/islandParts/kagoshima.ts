import {
  p,
  model,
  body,
  head,
  eyes,
  crown,
  band,
  ring,
  leaf,
  pipe,
  sides,
  boots,
  flare,
  steam,
  circle,
} from './parts';

function pig() {
  const m = model();
  boots(m, p.white, 0.34, 1.071);
  body(m, p.night, [0, 0.72, -0.115], [0.679, 0.577, 0.678], 0.856);
  const skin = body(m, p.night, [0, 1.248, 0.186], [0.589, 0.522, 0.512], 0.797);
  eyes(m, skin, 1.272, 0.261, 0.866);
  m.ell(p.paper, 0, 1.122, 0.658, 0.254, 0.161, 0.112);
  m.ell(p.gray, 0, 1.603, 0.121, 0.657, 0.286, 0.613);
  band(m, p.silver, 1.592, 0.641, 0.594, 0.046, 0, 0.121);
  m.ell(p.gray, 0, 1.818, 0.153, 0.093, 0.146, 0.093);
  for (const s of sides) {
    m.ell(p.ink, s * 0.09, 1.121, 0.766, 0.032, 0.068, 0.023);
    m.ell(p.night, s * 0.452, 1.758, 0.011, 0.124, 0.236, 0.132, 0, 0, -s * 0.592);
    m.part(13);
    m.ell(p.night, s * 0.68, 0.771, 0.093, 0.168, 0.298, 0.186, 0, 0, s * 0.233);
    m.ell(p.white, s * 0.724, 0.559, 0.173, 0.151, 0.147, 0.151);
    for (let i = 0; i < 2; i++)
      m.ell(i ? p.gray : p.silver, s * 0.668, 0.903 + i * 0.11, 0.064, 0.251, 0.144, 0.312, 0, 0, -s * 0.36);
    m.part(0);
  }
  ring(m, p.ink, 0.278, 0.687, -0.764, 0.166, 0.154, 0.033);
  band(m, p.brown, 0.508, 0.633, 0.648, 0.066, 0, -0.12);
  body(m, p.gold, [0, 0.506, 0.527], [0.094, 0.087, 0.038], 0.45);
  return m;
}
function daikon(big: boolean) {
  const m = model();
  head(m, p.white, [0, 0.846, 0], [0.724, 0.644, 0.689], big, 0.842, 0.229, 0.963);
  m.rod(p.paper, [0, 0.344, 0], [0.087, 0.016, 0.031], 0.316, 0.016);
  m.ell(p.sprout, 0, 1.346, 0, 0.486, 0.182, 0.465);
  for (const s of [-1, 0, 1])
    leaf(
      m,
      s ? p.green : p.leaf,
      [0, 1.431, 0],
      [s * (big ? 0.638 : 0.385), 1.929 - 0.147 * Math.abs(s), -0.101],
      0.188,
    );
  if (big) {
    band(m, p.leaf, 1.378, 0.447, 0.44, 0.047);
    for (const s of sides) {
      leaf(m, p.green, [s * 0.517, 1.173, -0.132], [s * 0.824, 0.316, -0.268], 0.252);
      m.ell(p.paper, s * 0.281, 0.557, 0.586, 0.429, 0.134, 0.127, 0, 0, s * 0.268);
    }
    pipe(
      m,
      p.green,
      [
        [-0.681, 1.083, 0.183],
        [-0.572, 0.767, 0.435],
        [-0.333, 0.524, 0.567],
        [0.387, 0.489, 0.48],
        [0.546, 0.46, 0.38],
      ],
      0.047,
    );
  }
  return m;
}
function crane(fly: boolean) {
  const m = model();
  m.ell(p.gray, 0, 0.825, -0.084, 0.439, 0.391, 0.701);
  m.part(15);
  m.ell(p.slate, 0, 0.883, -0.652, 0.257, 0.132, 0.512, -0.155);
  m.part(0);
  pipe(
    m,
    p.paper,
    [
      [0, 0.919, 0.329],
      [-0.036, 1.204, 0.524],
      [-0.224, 1.498, 0.392],
      [-0.417, 1.623, 0.507],
    ],
    0.183,
    0.113,
  );
  m.ell(p.night, -0.453, 1.629, 0.527, 0.213, 0.166, 0.181);
  m.ell(p.white, -0.506, 1.591, 0.589, 0.176, 0.104, 0.137);
  m.ell(p.red, -0.451, 1.758, 0.534, 0.119, 0.062, 0.109);
  m.rod(p.tan, [-0.611, 1.607, 0.626], [-1.01, 1.551, 0.776], 0.085, 0.004);
  for (const s of sides) {
    m.ell(p.ink, -0.525, 1.643, 0.54 + s * 0.159, 0.031, 0.033, 0.029);
    const z = fly ? -0.919 : 0.073,
      h = fly ? 0.485 : 0.083;
    m.part(11);
    m.rod(p.night, [0.167 * s, 0.677, 0], [0.168 * s, h, z], 0.031);
    for (let i = -1; i <= 1; i++)
      m.rod(
        p.night,
        [0.168 * s, h, z],
        [(0.168 + 0.063 * i) * s, h - 0.046, z + (fly ? -0.24 : 0.197)],
        0.024,
        0.009,
      );
    m.part(5);
    for (let i = 0; i < 6; i++) {
      const x = fly ? 0.52 + i * 0.112 : 0.35 + i * 0.021;
      m.ell(
        i < 3 ? p.slate : p.night,
        x * s,
        fly ? 1.026 + i * 0.084 : 0.87,
        -0.165 - i * 0.078,
        fly ? 0.367 : 0.112,
        0.165,
        fly ? 0.219 : 0.392,
        fly ? 0.143 : -0.209,
        0,
        fly ? s * 0.791 : 0,
      );
    }
    m.ell(p.silver, 0.357 * s, 0.921, 0.093, 0.133, 0.19, 0.344, -0.123, 0, s * 0.288);
    m.part(0);
    if (fly)
      pipe(
        m,
        p.aqua,
        [
          [s * 0.731, 0.41, 0.119],
          [s * 0.981, 0.387, 0.172],
          [s * 1.173, 0.468, 0.013],
          [s * 1.037, 0.515, -0.219],
        ],
        0.017,
        0.008,
      );
  }
  return m;
}
function pot(big: boolean) {
  const m = model();
  boots(m, p.green, 0.216, 0.829);
  head(m, p.leaf, [0, 0.811, 0], [0.532, 0.551, 0.5], big, 0.834, 0.215, 0.917);
  for (const s of sides) leaf(m, p.green, [s * 0.385, 0.766, 0], [s * 0.732, 1.259, -0.088], 0.173);
  const r = big ? 0.506 : 0.367;
  m.ell(p.brown, 0, 1.483, 0, r, 0.256, r);
  m.ell(p.tan, 0, 1.693, 0, r * 0.713, 0.082, r * 0.713);
  m.ell(p.bark, 0, 1.777, 0, 0.083, 0.082, 0.083);
  ring(m, p.brown, r, 1.495, 0, 0.219, 0.151, 0.044);
  pipe(
    m,
    p.brown,
    [
      [-0.29, 1.46, 0],
      [-0.491, 1.516, 0],
      [-0.653, 1.703, 0],
    ],
    0.113,
    0.062,
  );
  if (big) {
    band(m, p.gold, 1.484, r, r, 0.021);
    band(m, p.yellow, 0.562, 0.47, 0.449, 0.029);
    for (let i = -1; i <= 1; i++) steam(m, i * 0.204, 1.683, -0.225, 0.518 + 0.115 * i);
  }
  return m;
}
function volcano(ash: boolean) {
  const m = model(),
    rock = ash ? p.gray : p.brown,
    line = ash ? p.red : p.vermilion;
  body(m, rock, [0, 0.788, 0], [0.671, 0.617, 0.454], 0.54);
  const skin = body(m, rock, [0, 1.386, 0.072], [0.512, 0.484, 0.436], 0.499);
  eyes(m, skin, 1.344, 0.211, 0.935, p.yellow);
  m.rod(line, [-0.195, 1.149, 0.501], [0.195, 1.149, 0.501], 0.028);
  for (const s of sides) {
    m.part(11);
    body(m, rock, [s * 0.36, 0.211, 0.004], [0.268, 0.23, 0.319], 0.429);
    m.part(13);
    body(m, rock, [s * 0.714, 0.951, 0], [0.314, 0.353, 0.318], 0.506);
    m.part(14);
    body(m, rock, [s * 0.843, 0.549, 0.163], [0.261, 0.266, 0.326], 0.434);
    for (let i = 0; i < 3; i++)
      m.ell(ash ? p.slate : p.bark, s * 0.817 + i * 0.101 - 0.101, 0.509, 0.457, 0.065, 0.099, 0.048);
    m.part(0);
    pipe(
      m,
      line,
      [
        [0.586 * s, 0.969, 0.374],
        [0.341 * s, 0.823, 0.459],
        [0.378 * s, 0.71, 0.46],
        [0.204 * s, 0.536, 0.464],
      ],
      0.025,
    );
    m.part(13);
    pipe(
      m,
      line,
      [
        [0.671 * s, 1.17, 0.287],
        [0.79 * s, 0.984, 0.323],
        [0.731 * s, 0.89, 0.346],
      ],
      0.017,
    );
    m.part(0);
    if (ash)
      for (let i = 0; i < 3; i++)
        m.ell(p.silver, s * (0.671 + i * 0.169), 1.534 + i * 0.206, 0.062, 0.063, 0.059, 0.066);
  }
  m.rod(rock, [0, 1.54, 0.018], [0, 1.956, 0.021], 0.531, 0.294, 9);
  band(m, p.ink, 1.93, 0.303, 0.303, 0.033);
  m.ell(p.orange, 0, 1.962, 0, 0.267, 0.038, 0.264);
  for (const k of [-1, 0, 1]) flare(m, k * 0.144, 1.91, -0.033, k ? 0.319 : 0.512);
  circle(6, (x, z, _, i) =>
    m.ell(
      ash ? p.silver : p.slate,
      x * (ash ? 0.367 : 0.194),
      2.191 + i * 0.041,
      z * 0.162 - 0.175,
      ash ? 0.271 : 0.169,
      0.159,
      0.177,
    ),
  );
  crown(m, 1.949, 0.147);
  return m;
}
export const kagoshima = {
  'kagoshima-kurogane-boo': pig,
  'kagoshima-maru-daikon': () => daikon(false),
  'kagoshima-daikon-shogun': () => daikon(true),
  'kagoshima-nabezurun': () => crane(false),
  'kagoshima-watari-zuru': () => crane(true),
  'kagoshima-chappa': () => pot(false),
  'kagoshima-shincha-dou': () => pot(true),
  'kagoshima-boss-sakurajimaguma': () => volcano(false),
  'kagoshima-boss-sakurajimaguma.p0': () => volcano(true),
};
