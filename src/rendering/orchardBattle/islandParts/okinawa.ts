import { p, model, head, body, eyes, band, pipe, sides, circle, gleam, type Vec } from './parts';
import { dragon } from './dragons';

function jellyfish(rainbow: boolean) {
  const m = model(),
    w = rainbow ? 0.826 : 0.694,
    y = rainbow ? 1.279 : 1.069;
  const skin = head(m, p.aqua, [0, y, 0], [w, 0.541, w * 0.96], rainbow, y + 0.014, 0.244, 1.018);
  const colors = [p.blue, p.violet, p.blush, p.cream, p.mint];
  if (rainbow)
    colors.forEach((c, i) => {
      const h = y + 0.127 + 0.062 * i,
        r = skin(0, h);
      band(m, c, h, r * 1.04, r, 0.036);
    });
  circle(rainbow ? 13 : 10, (x, z, a, i) => {
    const c = rainbow ? colors[i % 5]! : i % 2 ? p.sky : p.teal;
    const pts = Array.from({ length: 12 }, (_, j): Vec => [
      x * (w * 0.718 + 0.083 * Math.sin(j * 0.739 + a)) + 0.063 * Math.sin(j * 0.738 + a),
      y - 0.26 - j * (rainbow ? 0.077 : 0.061),
      z * (w * 0.674 + 0.083 * Math.cos(j * 0.761 + a)),
    ]);
    pipe(m, c, pts, 0.039, 0.015);
    const end = pts[pts.length - 1]!;
    m.ell(c, ...end, 0.039, 0.062, 0.039);
    m.ell(p.mint, x * w * 0.759, y - 0.305, z * w * 0.72, 0.143, 0.118, 0.151);
  });
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const x = s * (0.417 + i * 0.056),
        h = y + 0.223 - 0.111 * i;
      m.ell(p.ice, x, h, skin(x, h) + 0.008, 0.029 + 0.01 * i, 0.034 + 0.01 * i, 0.023);
    }
    if (rainbow) gleam(m, s * 0.868, y + 0.253, 0.16, 0.118, p.yellow);
  }
  return m;
}
function rail(run: boolean) {
  const m = model();
  body(m, p.brown, [0, 0.748, -0.109], [0.484, 0.541, 0.56], 0.921);
  const skin = body(m, p.night, [0, 1.293, 0.143], [0.456, 0.457, 0.42], 0.912);
  if (run) {
    eyes(m, skin, 1.349, 0.196, 0.808);
    band(m, p.red, 1.53, 0.392, 0.357, 0.061, 0, 0.143);
    for (const k of sides)
      m.ell(p.red, 0.369, 1.511 + k * 0.067, -0.211, 0.261, 0.052, 0.079, 0, 0.66, k * 0.503);
  } else
    for (const s of sides) {
      m.ell(p.paper, s * 0.188, 1.347, 0.526, 0.068, 0.091, 0.044);
      m.ell(p.ink, s * 0.178, 1.337, 0.559, 0.038, 0.064, 0.02);
      m.ell(p.white, s * 0.171, 1.364, 0.576, 0.015, 0.015, 0.01);
      m.ell(p.blush, s * 0.275, 1.238, 0.471, 0.056, 0.027, 0.02);
    }
  m.rod(p.vermilion, [0, 1.231, 0.526], [0, 1.159, 0.869], 0.108, 0.015, 7);
  m.rod(p.brick, [0, 1.167, 0.514], [0, 1.136, 0.843], 0.086, 0.012, 7);
  for (const s of sides) {
    const h = run && s < 0 ? 0.347 : 0.079,
      z = run ? s * 0.362 : 0.062;
    m.part(11);
    pipe(
      m,
      p.red,
      [
        [0.165 * s, 0.486, 0.033],
        [0.195 * s, 0.301 + (h - 0.079), z * 0.284],
        [0.216 * s, h, z],
      ],
      0.044,
      0.036,
    );
    for (const k of [-1, 0, 1])
      m.rod(
        p.vermilion,
        [s * 0.216, h, z],
        [0.211 * s + 0.117 * k, h - 0.049, z + 0.213 - 0.029 * Math.abs(k)],
        0.027,
        0.012,
      );
    m.part(5);
    m.ell(
      p.night,
      s * 0.432,
      0.865,
      -0.049,
      0.168,
      0.204,
      0.42,
      run ? -0.211 : 0.286,
      run ? -s * 0.693 : -s * 0.177,
    );
    m.part(0);
    for (let i = 0; i < 3; i++)
      m.ell(p.sand, s * (0.256 + i * 0.021), 0.57 + 0.108 * i, 0.332, 0.11, 0.023, 0.037, 0, 0, s * 0.369);
  }
  m.part(15);
  m.ell(p.night, 0, 0.904, -0.625, 0.17, 0.098, 0.297, 0.367);
  m.part(0);
  return m;
}
export const okinawa = {
  'okinawa-garasu-kurage': () => jellyfish(false),
  'okinawa-niji-kurage': () => jellyfish(true),
  'okinawa-yanbaru-totto': () => rail(false),
  'okinawa-yanbaru-kakeru': () => rail(true),
  'okinawa-boss-dairyuchu': () => dragon('okinawa', false),
  'okinawa-boss-dairyuchu.p0': () => dragon('okinawa', true),
};
