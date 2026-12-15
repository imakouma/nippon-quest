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
  crown,
  horn,
  boots,
  flame,
  sprout,
  spiral,
  type Builders,
} from './parts';
function orange(grown: boolean) {
  const m = model();
  const skin = body(m, p.orange, [0, 0.795, 0], [0.838, 0.667, 0.756], grown ? 0.689 : 1);
  face(m, skin, 0.8, 0.23, 1, grown ? 'stern' : 'smile');
  boots(m, p.amber, 0.387, 0.8);
  for (let i = 0; i < 16; i++) {
    const a = (i * 2 * PI) / 16;
    const y = i % 2 ? 1.149 : 0.45;
    m.ell(p.amber, 0.739 * sin(a), y, 0.651 * cos(a), 0.031, 0.027, 0.025);
  }
  m.rod(p.green, [0, 1.401, 0], [0, 1.552, 0], 0.145, 0.09);
  if (grown) {
    for (const s of sides) {
      sprout(m, 0, 1.502, 0, s * 1.1);
      m.ell(p.orange, s * 0.758, 0.698, -0.1, 0.149, 0.215, 0.174, 0, 0, -s * 0.27);
    }
  } else m.ell(p.leaf, 0.096, 1.509, 0.027, 0.156, 0.07, 0.129, 0, 0, 0.318);
  return m;
}

function charcoal(grown: boolean) {
  const m = model(),
    skin = body(m, p.slate, [0, 0.823, 0], [0.584, 0.671, 0.55], 0.49);
  face(m, skin, 0.851, 0.218, 1, grown ? 'stern' : 'smile');
  boots(m, p.night, 0.332, 0.77);
  for (let j = 0; j < 14; j++) {
    const a = (j * PI) / 7;
    m.ell(j % 2 ? p.night : p.gray, 0.555 * sin(a), 0.855, -0.499 * cos(a), 0.045, 0.437, 0.045);
  }
  m.rod(p.ink, [0, 1.341, 0], [0, 1.456, 0], 0.625, 0.612, 18);
  m.ell(p.vermilion, 0, 1.444, 0, 0.602, 0.096, 0.572);
  for (let i = -1; i <= 1; i++) flame(m, 0.273 * i, 1.447, -0.018, i === 0 ? 1.05 : 0.677);
  for (const s of sides) {
    m.ell(p.night, s * 0.592, 0.761, 0.042, 0.21, 0.122, 0.167, 0, 0, s * 0.65);
    if (grown) {
      flame(m, 0.7 * s, 0.79, 0, 0.555);
      flame(m, 0.465 * s, 1.395, -0.192, 0.936);
      m.rod(p.vermilion, [s * 0.203, 0.228, 0.414], [s * 0.376, 0.46, 0.529], 0.036, 0.018);
      m.rod(p.vermilion, [s * 0.374, 0.45, 0.53], [s * 0.39, 0.579, 0.521], 0.02);
    }
  }
  return m;
}

function lighthouse() {
  const m = model();
  body(m, p.slate, [0, 0.106, 0], [0.929, 0.111, 0.67], 0.51);
  m.rod(p.paper, [0, 0.179, 0], [0, 1.343, 0], 0.624, 0.439, 32);
  band(m, p.red, 0.668, 0.558, 0.558, 0.075);
  body(m, p.blue, [0, 0.334, 0.587], [0.127, 0.168, 0.042], 0.38);
  face(
    m,
    (x, y) => Math.sqrt(Math.max(0.02, (0.652 - 0.158 * y) ** 2 - x * x)),
    1.015,
    0.177,
    0.901,
    'stern',
  );
  m.rod(p.navy, [0, 1.305, 0], [0, 1.393, 0], 0.527, 0.507, 22);
  m.rod(p.cream, [0, 1.376, 0], [0, 1.686, 0], 0.351, 0.35, 20);
  for (let i = 0; i < 6; i++)
    m.rod(
      p.blue,
      [0.341 * sin((i * PI) / 3), 1.38, 0.341 * cos((i * PI) / 3)],
      [0.341 * sin((i * PI) / 3), 1.699, 0.341 * cos((i * PI) / 3)],
      0.018,
    );
  m.rod(p.navy, [0, 1.664, 0], [0, 1.848, 0], 0.476, 0.204, 20);
  m.ell(p.gold, 0, 1.867, 0, 0.086, 0.08, 0.08);
  for (const s of sides) {
    m.rod(p.gold, [0.307 * s, 1.514, 0], [0.89 * s, 1.514, 0], 0.042, 0.131);
    m.rod(p.cream, [0.871 * s, 1.514, 0], [1 * s, 1.514, 0], 0.19, 0.213);
    m.ell(p.gray, s * 0.681, 0.205, -0.045, 0.254, 0.181, 0.209);
  }
  return m;
}

function falls(grown: boolean) {
  const m = model();
  const skin = body(
    m,
    grown ? p.azure : p.ice,
    [0, 0.606, 0],
    [0.77, grown ? 0.591 : 0.516, 0.594],
    grown ? 0.488 : 1,
  );
  face(m, skin, 0.654, 0.251, 1.1, grown ? 'stern' : 'smile');
  for (const s of sides) {
    m.ell(p.sky, s * 0.748, 0.529, -0.075, 0.16, 0.15, 0.114);
    m.ell(p.ice, s * 0.376, 0.137, 0.147, 0.235, 0.106, 0.216);
    if (!grown) {
      shape(
        m,
        p.paper,
        [
          [0.34 * s, 0.943, 0, 0.143],
          [0.494 * s, 1.298, -0.021, 0.098],
          [0.445 * s, 1.635, 0, 0.017],
        ],
        true,
      );
      m.ell(p.sky, s * 0.72, 1.426, -0.02, 0.062, 0.121, 0.063, 0, 0, s * 0.283);
    }
  }
  if (grown) {
    body(m, p.blue, [0, 0.967, -0.305], [0.74, 0.66, 0.426], 0.455);
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.164;
      shape(
        m,
        i % 2 ? p.ice : p.paper,
        [
          [x, 0.846 + 0.203 * cos(i * 0.557), 0.424, 0.081, 0.054],
          [x, 1.38, 0.31, 0.102, 0.09],
          [x, 1.628, 0.076, 0.106, 0.094],
          [x, 1.678, -0.252, 0.107, 0.16],
          [x, 1.48, -0.574, 0.103, 0.139],
          [x, 0.469, -0.695, 0.09, 0.09],
        ],
        true,
        10,
      );
    }
  }
  return m;
}
function kuroshio(awakened: boolean) {
  const m = model(),
    c = awakened ? p.teal : p.navy;
  band(m, c, 0.283, 0.706, 0.552, 0.249);
  m.ell(c, 0, 0.347, -0.19, 0.598, 0.337, 0.546);
  shape(m, c, [
    [0.057, 0.246, 0, 0.46],
    [0.15, 0.664, -0.193, 0.385],
    [0, 1.063, 0, 0.398],
    [0, 1.441, 0, 0.491],
  ]);
  for (let i = 0; i < 4; i++)
    m.ell(
      awakened ? p.mint : p.sky,
      0.075 - 0.025 * i,
      0.445 + i * 0.133,
      0.311 - i * 0.014,
      0.304,
      0.112,
      0.077,
    );
  const head = body(m, c, [0, 1.39, 0], [0.662, 0.52, 0.564], 0.807);
  face(m, head, 1.451, 0.244, 1.02, 'stern');
  m.ell(c, 0, 1.238, 0.466, 0.417, 0.244, 0.215);
  body(m, p.ink, [0, 1.192, 0.668], [0.291, 0.087, 0.039], 0.426);
  for (const s of sides) {
    for (const k of [1, 2])
      m.rod(p.paper, [s * 0.094 * k, 1.25, 0.706], [s * 0.094 * k, 1.161, 0.707], 0.035, 0.003, 8);
    for (let i = 0; i < 4; i++)
      m.ell(
        i % 2 ? p.ice : p.paper,
        s * (0.64 + 0.045 * sin(i)),
        1.051 + i * 0.215,
        -0.119,
        0.156,
        0.276,
        0.298,
        0,
        0,
        -s * (0.395 + i * 0.119),
      );
    m.ell(p.ice, 0.59 * s, 0.405, 0.498, 0.317, 0.092, 0.088, 0, 0, s * 0.439);
    if (awakened) {
      horn(m, 0.433 * s, 1.685, 0.014, s * 1.274);
      spiralAtEar(s);
    }
  }
  function spiralAtEar(s: number) {
    const n = m.vertices.length;
    spiral(m, p.mint, 1.678, 0.131, 0.244, 1.306, 0.041);
    for (let k = n; k < m.vertices.length; k += 9) m.vertices[k]! += s * 0.951;
  }
  shape(
    m,
    c,
    [
      [-0.243, 0.24, -0.437, 0.225],
      [-0.828, 0.346, -0.57, 0.179],
      [-0.988, 0.535, -0.508, 0.131],
      [-0.894, 0.723, -0.39, 0.014],
    ],
    true,
  );
  crown(m, 1.889, 0.25);
  return m;
}
export const wakayama: Builders = {
  'wakayama-koromikan': () => orange(false),
  'wakayama-morimori-mikan': () => orange(true),
  'wakayama-kankantan': () => charcoal(false),
  'wakayama-bincho-homura': () => charcoal(true),
  'wakayama-mamori-toudai': lighthouse,
  'wakayama-shibukin': () => falls(false),
  'wakayama-ootakimaru': () => falls(true),
  'wakayama-boss-kuroshio-ryu': () => kuroshio(false),
  'wakayama-boss-kuroshio-ryu.p0': () => kuroshio(true),
};
