import {
  model,
  body,
  face,
  sides,
  band,
  p,
  shape,
  sin,
  cos,
  PI,
  twinHead,
  spiral,
  horn,
  type Builders,
} from './parts';

function tower() {
  const m = model();
  for (let i = 0; i < 3; i++) {
    const y = 0.3 + i * 0.49,
      w = 0.84 - i * 0.152;
    body(m, i === 2 ? p.orange : p.paper, [0, y, 0], [w, 0.28, w * 0.8], 0.42);
    body(m, i === 0 ? p.green : p.leaf, [0, y - 0.088, 0], [w + 0.022, 0.222, w * 0.8 + 0.02], 0.46);
    for (const s of sides)
      m.ell(p.forest, s * w * 0.54, y + 0.106, -0.11, w * 0.49, 0.185, w * 0.68, 0, 0, s * 0.46);
    if (i < 2) for (const s of sides) m.ell(p.red, s * w * 0.47, y + 0.202, w * 0.77, 0.085, 0.05, 0.032);
  }
  face(m, () => 0.576, 0.798, 0.23, 0.865, 'stern');
  m.ell(p.orange, 0, 1.506, 0, 0.52, 0.149, 0.405);
  for (const x of [-0.3, 0, 0.3]) m.ell(p.cream, x, 1.607, 0, 0.021, 0.018, 0.216, 0.05, 0.25);
  body(m, p.forest, [0, 1.603, 0], [0.13, 0.06, 0.43], 0.4);
  return m;
}
function inkDragon(grown: boolean) {
  const m = model(),
    w = grown ? 0.61 : 0.55;
  const mask = body(m, p.night, [0, 0.83, 0], [w, 0.72, 0.52], 0.37);
  face(m, mask, 1, 0.23, 1, grown ? 'stern' : 'smile');
  for (const s of sides) {
    shape(m, p.indigo, [
      [s * 0.43, 1.35, 0, 0.17, 0.26],
      [s * 0.46, 1.58, -0.02, 0.135, 0.196],
      [s * 0.56, 1.85, -0.1, 0.005],
    ]);
    m.ell(p.violet, s * 0.472, 1.589, 0.124, 0.053, 0.11, 0.033, 0, 0, -s * 0.257);
    m.ell(p.indigo, s * 0.577, 0.735, 0, 0.142, 0.216, 0.166, 0, 0, s * 0.7);
    if (grown) {
      horn(m, s * 0.3, 1.42, 0.28, s * 0.822);
      for (let i = 0; i < 3; i++)
        m.ell(
          i === 1 ? p.violet : p.indigo,
          s * (0.665 + 0.094 * i),
          0.788 + 0.135 * i,
          -0.226,
          0.173,
          0.382 - 0.043 * i,
          0.099,
          0,
          0,
          -s * 0.667,
        );
      m.ell(p.night, s * 0.43, 0.137, 0.133, 0.24, 0.144, 0.315);
      for (let i = -1; i <= 1; i++) m.ell(p.paper, s * 0.446 + 0.09 * i, 0.103, 0.403, 0.037, 0.047, 0.092);
    } else m.ell(p.indigo, s * 0.5, 0.147, -0.11, 0.264, 0.107, 0.322);
  }
  for (const y of grown ? [0.33, 0.454, 0.58] : [0.29, 1.334]) band(m, p.gold, y, w * 0.99, 0.52, 0.032);
  if (grown)
    shape(
      m,
      p.indigo,
      [
        [0, 0.5, -0.38, 0.19],
        [0.5, 0.42, -0.73, 0.18],
        [0.849, 0.59, -0.79, 0.12],
        [1.087, 0.884, -0.76, 0.035],
      ],
      true,
    );
  else spiral(m, p.gold, 0.41, 0.287, 0.225, 1.19, 0.031);
  return m;
}
function somen(grown: boolean) {
  const m = model();
  const bowl = body(m, p.sky, [0, 0.539, 0], [0.84, 0.523, 0.756], 0.88);
  face(m, bowl, 0.52, 0.245, 1, grown ? 'stern' : 'smile');
  band(m, p.blue, 0.157, 0.418, 0.349, 0.058);
  band(m, p.ice, 0.829, 0.778, 0.681, 0.076);
  m.ell(p.paper, 0, 0.854, 0, 0.789, 0.165, 0.69);
  for (const s of sides) m.ell(p.azure, 0.792 * s, 0.586, 0, 0.14, 0.22, 0.094, 0, 0, -s * 0.666);
  for (let i = 0; i < 4; i++) band(m, p.white, 0.947, 0.609 - i * 0.145, 0.537 - i * 0.13, 0.068);
  if (grown) {
    for (let j = 0; j < 7; j++) {
      const a = (j * PI * 2) / 7;
      shape(
        m,
        j % 2 ? p.ice : p.paper,
        [
          [0.1 * sin(a), 0.94, 0.1 * cos(a), 0.078],
          [0.163 * sin(a + 0.9), 1.236, 0.163 * cos(a + 0.9), 0.089],
          [0.316 * sin(a + 1.82), 1.543, 0.316 * cos(a + 1.82), 0.093],
          [0.424 * sin(a + 2), 1.716, 0.424 * cos(a + 2), 0.074],
        ],
        false,
        9,
      );
    }
    for (const s of sides)
      for (let i = 0; i < 2; i++)
        m.ell(p.azure, s * (0.62 + i * 0.13), 1.31 + i * 0.21, 0.06, 0.067, 0.121, 0.075, 0, 0, s * 0.47);
  } else {
    for (const s of sides)
      m.rod(p.brown, [0.17 + s * 0.062, 0.86, 0], [0.772 + s * 0.076, 1.63, -0.15], 0.023, 0.039);
    for (const x of [-0.38, 0.12, 0.32]) m.ell(x < 0 ? p.blush : p.lime, x, 1.014, 0.25, 0.06, 0.041, 0.044);
  }
  return m;
}

function matcha(grown: boolean) {
  const m = model();
  for (const s of sides) {
    const x = s * 0.455;
    twinHead(m, p.green, x, 0.992, 0.428, 0.445, 0.408, grown);
    m.rod(p.tan, [x, 1.317, 0], [x, 1.696, 0], 0.098, 0.227);
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6;
      m.rod(
        p.sand,
        [x + 0.12 * sin(a), 1.479, 0.12 * cos(a)],
        [x + 0.251 * sin(a), 1.736, 0.251 * cos(a)],
        0.02,
        0.012,
        7,
      );
      const r = grown ? 0.319 : 0.272;
      shape(
        m,
        j % 2 ? p.forest : p.leaf,
        [
          [x + sin(a) * r, 0.047, cos(a) * r, 0.059],
          [x + sin(a) * r, 0.424, cos(a) * r, 0.065],
          [x + 0.135 * sin(a), 0.664, 0.135 * cos(a), 0.047],
        ],
        false,
        8,
      );
    }
    band(m, p.bark, 0.637, 0.135, 0.135, 0.037, x);
    band(m, p.brown, 1.458, 0.159, 0.159, 0.036, x);
    if (grown) {
      m.rod(p.cream, [x, 1.155, 0], [x, 1.298, 0], 0.417, 0.358, 24);
      for (let j = -2; j <= 2; j++)
        m.ell(p.lime, x + 0.37 * sin(j * 0.539), 1.23, 0.388 * cos(j * 0.539), 0.03, 0.03, 0.03);
      m.ell(p.cream, x + s * 0.365, 1.247, -0.2, 0.06, 0.188, 0.099, 0, 0, s * 0.74);
    }
  }
  return m;
}
export const nara: Builders = {
  'nara-happazushi-yagura': tower,
  'nara-suminosuke': () => inkDragon(false),
  'nara-sumiryu': () => inkDragon(true),
  'nara-somen-tsururi': () => somen(false),
  'nara-uzumaki-somen': () => somen(true),
  'nara-chasenmaru': () => matcha(false),
  'nara-matcha-arashi': () => matcha(true),
};
