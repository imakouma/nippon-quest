import { p, model, body, head, band, leaf, pipe, sides, boots, circle, steam } from './parts';
import { dragon } from './dragons';
function bath() {
  const m = model();
  body(m, p.brown, [0, 0.369, 0], [0.861, 0.353, 0.626], 0.34);
  for (const y of [0.121, 0.249, 0.396, 0.545]) body(m, p.tan, [0, y, 0], [0.877, 0.061, 0.639], 0.214);
  body(m, p.aqua, [0, 0.684, 0], [0.864, 0.077, 0.628], 0.324);
  head(m, p.apricot, [0, 0.986, 0], [0.68, 0.534, 0.53], true, 1.064, 0.229, 1.067, 0.717);
  m.ell(p.night, 0, 0.833, 0.516, 0.125, 0.087, 0.033);
  m.ell(p.blush, 0, 0.801, 0.538, 0.092, 0.042, 0.024);
  band(m, p.paper, 1.338, 0.544, 0.423, 0.068);
  band(m, p.sky, 1.341, 0.593, 0.47, 0.023);
  for (let i = -1; i <= 1; i++) steam(m, i * 0.267, 1.454, 0.017, i ? 0.613 : 0.853);
  for (const s of sides) {
    for (const z of [-0.521, 0.521]) body(m, p.bark, [0.811 * s, 0.392, z], [0.091, 0.397, 0.123], 0.381);
    m.ell(p.apricot, 0.623 * s, 0.717, 0.263, 0.115, 0.083, 0.137);
  }
  return m;
}
function citrus(soldier: boolean) {
  const m = model();
  if (soldier) boots(m, p.brown, 0.3, 0.853);
  const y = soldier ? 0.852 : 0.701;
  const skin = head(m, p.leaf, [0, y, 0], [0.708, 0.662, 0.688], soldier, y + 0.026, 0.248, 0.942);
  for (const s of sides) {
    leaf(
      m,
      p.green,
      [0.03 * s, y + 0.576, 0],
      [s * (soldier ? 0.644 : 0.44), y + (soldier ? 1.047 : 0.828), -0.108],
      0.181,
    );
    if (soldier) m.ell(p.green, 0.612 * s, y - 0.059, 0.131, 0.221, 0.176, 0.209);
  }
  m.rod(p.brown, [0, y + 0.594, 0], [0.061, y + 0.769, 0], 0.056, 0.034);
  for (let i = 0; i < 27; i++) {
    const x = 0.59 * Math.cos(i * 2.83),
      h = y + 0.496 * Math.sin(i * 1.37);
    if (Math.abs(x) < 0.429 && Math.abs(h - y) < 0.3) continue;
    const z = skin(x, h);
    if (z > 0.102) m.ell(p.green, x, h, z, 0.029, 0.03, 0.022, 0, 0, 0, 8);
  }
  if (!soldier) m.ell(p.ink, 0, y - 0.145, 0.688, 0.064, 0.076, 0.04);
  else {
    const x = -0.711,
      h = 0.645;
    m.rod(p.green, [x, h, 0.254], [x, h, 0.511], 0.319, 0.32, 24);
    m.rod(p.cream, [x, h, 0.487], [x, h, 0.53], 0.278, 0.278, 24);
    circle(8, (u, v) => m.rod(p.white, [x, h, 0.536], [x + 0.281 * u, h + 0.281 * v, 0.536], 0.014));
    m.rod(p.brown, [0.754, 0.39, 0.242], [0.813, 1.153, 0.147], 0.038);
    for (const s of sides) leaf(m, p.green, [0.784, 0.906, 0.153], [0.866 + s * 0.203, 1.462, 0.11], 0.167);
  }
  return m;
}
function horseMackerel() {
  const m = model();
  m.ell(p.teal, -0.078, 0.811, 0.031, 0.843, 0.477, 0.442);
  m.ell(p.cloud, -0.101, 0.696, 0.046, 0.81, 0.352, 0.453);
  m.ell(p.teal, -0.095, 0.91, 0.031, 0.791, 0.379, 0.448);
  for (const s of sides) {
    m.ell(p.ink, -0.568, 0.904, s * 0.379, 0.062, 0.082, 0.043);
    m.ell(p.white, -0.581, 0.936, s * 0.418, 0.019, 0.025, 0.012);
    pipe(
      m,
      p.gold,
      [
        [-0.818, 0.821, s * 0.253],
        [-0.462, 0.801, s * 0.454],
        [0.113, 0.78, s * 0.478],
        [0.637, 0.773, s * 0.284],
      ],
      0.024,
    );
    m.ell(p.sky, 0.052, 0.667, s * 0.484, 0.197, 0.089, 0.048, 0, 0, -0.357);
    m.rod(p.teal, [0.497, 0.801, 0.034], [1.048, 0.81 + s * 0.514, 0.013], 0.199, 0.005, 10);
    for (let i = 0; i < 4; i++) m.ell(p.ice, 0.61 * s + i * 0.166, 0.128, 0.15, 0.181, 0.121, 0.128);
  }
  m.rod(p.aqua, [-0.109, 1.132, 0], [0.188, 1.542, 0], 0.196, 0.006, 5);
  m.ell(p.blue, 0, 0.068, 0, 0.981, 0.081, 0.479);
  for (let i = -2; i <= 2; i++) m.ell(p.sky, i * 0.38, 0.143, 0, 0.241, 0.121, 0.195);
  return m;
}
function sumo() {
  const m = model();
  head(m, p.teal, [0, 0.972, 0], [0.658, 0.746, 0.608], true, 1.204, 0.206, 0.91);
  m.ell(p.paper, 0, 0.785, 0.256, 0.594, 0.44, 0.338);
  band(m, p.navy, 0.597, 0.592, 0.519, 0.118);
  m.rod(p.aqua, [0, 1.556, 0], [0, 1.861, -0.202], 0.221, 0.003, 5);
  for (const s of sides) {
    m.ell(p.teal, 0.316 * s, 0.228, 0.013, 0.443, 0.154, 0.256, 0, 0, -s * 0.399);
    m.rod(p.teal, [s * 0.458, 1.007, 0], [s * 0.812, 1.167, s * 0.497], 0.168, 0.191);
    m.ell(p.sky, s * 0.784, 1.194, s * 0.518, 0.234, 0.238, 0.069, 0, s * 0.244);
    for (let i = 0; i < 3; i++)
      m.rod(
        p.ice,
        [s * (0.095 + i * 0.102), 0.538, 0.618],
        [s * (0.094 + i * 0.123), 0.369, 0.643],
        0.026,
        0.014,
      );
  }
  return m;
}
function logs() {
  const m = model();
  head(m, p.beige, [0, 0.676, 0], [0.481, 0.537, 0.473], true, 0.794, 0.182, 0.778);
  boots(m, p.tan, 0.257, 0.845);
  m.ell(p.brown, 0, 1.194, 0, 0.73, 0.378, 0.639);
  for (let i = -2; i <= 2; i++)
    m.ell(p.sand, i * 0.186, 1.43 - 0.043 * Math.abs(i), 0.431, 0.057, 0.097, 0.046, 0.511, 0, i * 0.283);
  for (const s of sides) {
    m.rod(p.bark, [s * 0.583, 0.291, -0.417], [s * 0.583, 0.463, 0.317], 0.246, 0.246, 16);
    for (let i = 3; i >= 1; i--)
      m.rod(
        i % 2 ? p.sand : p.brown,
        [s * 0.583, 0.462, 0.316],
        [s * 0.583, 0.463, 0.339 + (3 - i) * 0.011],
        i * 0.063,
        i * 0.063,
        14,
      );
    for (let j = 0; j < 2; j++) {
      const x = s * (0.631 + j * 0.139),
        z = 0.173 - 0.371 * j;
      m.rod(p.beige, [x, 0.531, z], [x, 0.868 + 0.193 * j, z], 0.081, 0.064);
      m.ell(p.brown, x, 0.867 + 0.193 * j, z, 0.198, 0.113, 0.182);
    }
  }
  return m;
}
export const oita = {
  'oita-yubune-don': bath,
  'oita-kabosuppa': () => citrus(false),
  'oita-kabosu-daisho': () => citrus(true),
  'oita-sekiajiro': horseMackerel,
  'oita-oozeki-aji': sumo,
  'oita-hodagi-oh': logs,
  'oita-boss-yukemuryu': () => dragon('oita', false),
  'oita-boss-yukemuryu.p0': () => dragon('oita', true),
};
