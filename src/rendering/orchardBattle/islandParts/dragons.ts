import {
  p,
  model,
  body,
  eyes,
  crown,
  band,
  ring,
  pipe,
  sides,
  circle,
  steam,
  gleam,
  type Vec,
} from './parts';

// The three local dragons have different supports: Unzen clouds, a foaming pool, and a stone column.
export function dragon(home: 'nagasaki' | 'oita' | 'okinawa', phase: boolean) {
  const m = model(),
    pillar = home === 'okinawa',
    water = home === 'oita',
    heated = phase && !pillar;
  const main = pillar ? (phase ? p.red : p.gray) : water ? (phase ? p.vermilion : p.blue) : p.azure;
  const edge = pillar ? (phase ? p.gold : p.silver) : water ? (phase ? p.apricot : p.sky) : p.ice;
  const hot = phase ? p.gold : p.ice;
  if (pillar) {
    m.rod(p.slate, [0, 0.031, 0], [0, 1.352, 0], 0.27, 0.214, 12);
    for (const y of [0.095, 0.208, 1.306]) band(m, phase ? p.ochre : p.gray, y, 0.312, 0.312, 0.061);
    const loop = Array.from({ length: 51 }, (_, i): Vec => [
      0.399 * Math.sin(i * 0.257),
      0.185 + i * 0.022,
      0.399 * Math.cos(i * 0.257),
    ]);
    pipe(m, main, loop, 0.141, 0.197);
    loop.forEach(([x, y, z], i) => {
      if (i % 2 === 0) m.ell(edge, 1.331 * x, y, 1.331 * z, 0.071, 0.071, 0.071, 0, 0, 0, 8);
    });
  } else {
    m.ell(water ? p.slate : p.cloud, 0, 0.147, 0, 0.911, 0.152, 0.584);
    m.ell(heated ? p.apricot : p.sky, 0, 0.188, 0, 0.864, 0.081, 0.566);
    circle(14, (x, z, _, i) => {
      if (!water)
        m.ell(
          heated ? p.apricot : p.paper,
          x * 0.738,
          0.242,
          z * 0.494,
          0.207,
          0.166 + 0.086 * (i % 2),
          0.179,
        );
      else if (heated) m.ell(p.yellow, x * 0.663, 0.31 + (i % 3) * 0.105, z * 0.374, 0.064, 0.064, 0.063);
    });
    const line: Vec[] = [
      [0.911, 0.432, -0.138],
      [0.711, 0.355, -0.473],
      [0.319, 0.377, -0.65],
      [-0.141, 0.438, -0.571],
      [-0.274, 0.609, -0.232],
      [-0.202, 0.864, 0.015],
      [0, 1.079, 0.055],
      [0, 1.395, 0.073],
    ];
    pipe(m, main, line, 0.093, 0.337);
    for (let i = 0; i < 5; i++) {
      const x = -0.206 + i * 0.051,
        y = 0.553 + i * 0.139;
      m.ell(edge, x, y, 0.218, 0.285 + i * 0.011, 0.094, 0.149);
    }
    for (const s of sides) {
      m.ell(main, s * 0.519, 0.554, 0.1, 0.308, 0.167, 0.188, 0, 0, s * 0.721);
      for (let i = 0; i < 3; i++)
        m.rod(
          p.gold,
          [s * (0.651 + i * 0.072), 0.738, 0.121],
          [s * (0.702 + i * 0.072), 0.822, 0.256],
          0.05,
          0.002,
        );
      if (water) {
        for (let i = 0; i < 3; i++) {
          m.ell(p.white, s * (0.561 + i * 0.067), 0.891 + 0.117 * i, 0.013, 0.175, 0.184, 0.153);
          steam(m, s * (0.59 + i * 0.116), 0.965 + i * 0.068, 0.036, 0.851);
        }
      }
    }
  }
  const y = pillar ? 1.552 : 1.502;
  const skin = body(m, main, [0, y, 0.113], [0.559, 0.459, 0.466], 0.699);
  eyes(m, skin, y + 0.015, 0.253, 0.915, phase ? p.gold : p.paper);
  body(m, edge, [0, y - 0.232, 0.498], [0.354, 0.186, 0.279], 0.548);
  m.rod(p.night, [-0.275, y - 0.276, 0.759], [0.275, y - 0.276, 0.759], 0.021);
  for (const s of sides) {
    m.ell(p.night, s * 0.146, y - 0.189, 0.776, 0.039, 0.029, 0.015);
    m.rod(p.white, [s * 0.216, y - 0.253, 0.787], [s * 0.191, y - 0.341, 0.801], 0.034, 0.004);
    const c = pillar ? main : water ? hot : p.gold;
    pipe(
      m,
      c,
      [
        [s * 0.282, y + 0.26, 0.072],
        [s * 0.509, y + 0.478, -0.071],
        [s * (phase ? 0.833 : 0.702), y + (phase ? 0.83 : 0.683), -0.154],
      ],
      0.105,
      0.008,
    );
    if (water || phase) m.rod(c, [s * 0.513, y + 0.473, -0.052], [s * 0.427, y + 0.761, -0.063], 0.06, 0.003);
    for (let i = 0; i < 3; i++)
      m.rod(
        edge,
        [s * 0.378, y + 0.184 - 0.169 * i, 0.041],
        [s * (0.719 - 0.033 * i), y + 0.26 - 0.22 * i, -0.12],
        0.132,
        0.003,
        6,
      );
    if (pillar) {
      ring(m, phase ? p.ochre : p.slate, s * 0.626, y - 0.125, 0.309, 0.144, 0.123, 0.035);
      if (phase)
        for (let i = 0; i < 3; i++) gleam(m, s * (0.862 - 0.132 * i), 0.407 + i * 0.413, 0.134, 0.095);
    } else if (!water) {
      pipe(
        m,
        edge,
        [
          [s * 0.281, y - 0.216, 0.693],
          [s * 0.52, y - 0.146, 0.603],
          [s * 0.728, y - 0.197, 0.537],
          [s * 0.911, y - 0.477, 0.321],
          [s * 0.97, y - 0.386, 0.171],
        ],
        0.033,
        0.008,
      );
      if (heated) steam(m, s * 0.838, 0.29, -0.27, 0.746, p.apricot);
    }
  }
  crown(m, y + 0.441, 0.058);
  return m;
}
