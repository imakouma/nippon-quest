import {
  body,
  boots,
  band,
  crown,
  face,
  flame,
  glint,
  model,
  p,
  path,
  shape,
  sides,
  horn,
  type Builders,
  type Model,
  PI,
  cos,
  sin,
} from './parts';
function okonomi(double: boolean) {
  const m = model();
  boots(m, p.bark, 0.399, 0.859);
  const layers = double ? [p.tan, p.leaf, p.brown, p.tan, p.leaf] : [p.beige, p.leaf, p.tan];
  for (let i = 0; i < layers.length; i++) {
    const y = 0.123 + i * 0.102;
    m.rod(layers[i]!, [0, y, 0], [0, y + 0.118, 0], 0.731, 0.765, 28);
  }
  const y = 0.124 + layers.length * 0.102;
  m.rod(p.orange, [0, y, 0], [0, y + 0.461, 0], 0.743, 0.779, 32);
  face(m, (x) => Math.sqrt(0.76 ** 2 - x * x) + 0.01, y + 0.263, 0.235, 0.938, double ? 'stern' : 'smile');
  m.ell(p.brown, 0, y + 0.474, 0, 0.796, 0.151, 0.796, 0, 0, 0, 24);
  for (let i = -2; i <= 2; i++) {
    const z = i * 0.258,
      w = Math.sqrt(0.546 - z * z);
    path(
      m,
      p.paper,
      0.024,
      Array.from({ length: 9 }, (_, j) => {
        const x = w * (j / 4 - 1);
        return [x, y + 0.486 + 0.15 * Math.sqrt(1 - (x * x + z * z) / 0.635), z + 0.068 * sin(j * 2.23)];
      }),
    );
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    m.ell(p.leaf, 0.655 * sin(a), y + 0.573, 0.655 * cos(a), 0.027, 0.033, 0.054);
  }
  for (const i of [-1, 0, 1]) flame(m, i * 0.399, y + 0.606, -0.086, i ? 0.488 : 0.823);
  for (const s of sides) {
    m.part(13);
    m.ell(p.amber, s * 0.738, y + 0.18, 0, 0.188, 0.093, 0.11);
    m.part(14);
    m.rod(p.bark, [s * 0.873, y + 0.194, 0], [s * 0.915, y + 0.735, 0], 0.039);
    body(m, p.silver, [s * 0.931, y + 0.828, 0], [0.105, 0.15, 0.035], 0.41);
    m.part(0);
  }
  return m;
}

function oyster(large: boolean) {
  const m = model();
  const skin = body(m, p.beige, [0, 0.804, 0], [0.707, 0.487, 0.574]);
  face(m, skin, 0.828, 0.244, 0.989, large ? 'stern' : 'smile');
  for (const s of sides) {
    const y = 0.792 + 0.406 * s;
    m.ell(p.slate, 0, y, -0.134, 0.786, 0.315, 0.647, -s * 0.287);
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.354;
      m.ell(
        i % 2 === 0 ? p.silver : p.gray,
        0.459 * sin(a),
        y,
        -0.134 + 0.426 * cos(a),
        0.162,
        0.307,
        0.473,
        -s * 0.278,
        a,
      );
    }
    m.ell(p.blue, s * 0.696, 0.825, 0.037, 0.136, 0.179, 0.17);
    if (large)
      for (let i = -1; i <= 1; i++)
        m.rod(p.cloud, [s * 0.546, 1.255, 0.211 * i], [s * 0.697, 1.627, 0.322 * i], 0.076, 0.005);
  }
  if (large) band(m, p.azure, 0.094, 0.774, 0.613, 0.085);
  else m.ell(p.tan, 0, 0.087, 0, 0.801, 0.096, 0.683);
  return m;
}
function bridgeTurtle(large: boolean) {
  const m = model();
  boots(m, p.brown, 0.378, 0.851);
  const skin = body(m, p.tan, [0, 0.569, 0.121], [0.731, 0.446, 0.639], 0.74);
  face(m, skin, 0.597, 0.234, 0.952, large ? 'stern' : 'calm');
  m.ell(p.brown, 0, 0.51, -0.332, 0.753, 0.401, 0.49);
  for (const s of sides) {
    m.part(11);
    m.ell(p.brown, s * 0.642, 0.266, -0.232, 0.227, 0.206, 0.214);
    m.part(12);
    m.ell(p.amber, s * 0.602, 0.223, 0.329, 0.194, 0.138, 0.202);
    m.part(0);
  }
  if (large) {
    for (const s of sides) body(m, p.gray, [s * 0.535, 1.074, 0], [0.267, 0.281, 0.654], 0.509);
    body(m, p.silver, [0, 1.342, 0], [0.832, 0.208, 0.624], 0.582);
    for (let i = -2; i <= 2; i++)
      m.ell(i % 2 ? p.cloud : p.green, 0.254 * i, 1.487, -0.093, 0.183, 0.089, 0.212);
  } else {
    body(m, p.silver, [0, 1.17, 0], [0.69, 0.334, 0.618], 0.69);
    m.ell(p.green, -0.352, 1.435, 0.129, 0.188, 0.075, 0.227);
  }
  for (let i = 0; i < 9; i++) {
    const a = (PI * i) / 4.5;
    m.ell(p.gray, 0.608 * sin(a), 1.264, 0.595 * cos(a), 0.072, 0.034, 0.062);
  }
  return m;
}

function maple(m: Model, x: number, y: number, z: number, scale: number, fire: boolean) {
  for (let j = -2; j <= 2; j++) {
    const a = 0.621 * j;
    m.ell(
      j % 2 ? p.vermilion : fire ? p.gold : p.red,
      x + sin(a) * 0.24 * scale,
      y + cos(a) * 0.24 * scale,
      z,
      0.093 * scale,
      0.261 * scale,
      0.06 * scale,
      0,
      0,
      -a,
    );
  }
  m.rod(p.tan, [x, y - 0.143 * scale, z], [x, y + 0.275 * scale, z + 0.039], 0.019, 0.006);
}
function momiji(fire: boolean) {
  const m = model();
  band(m, p.azure, 0.26, 0.756, 0.498, 0.237);
  shape(m, p.azure, [
    [0, 0.132, 0, 0.444],
    [0, 0.597, -0.12, 0.425],
    [0, 1.021, -0.167, 0.33],
    [0, 1.442, 0, 0.427],
  ]);
  for (let i = 0; i < 6; i++) m.ell(p.ice, 0, 0.311 + i * 0.139, 0.226, 0.272, 0.096, 0.124);
  const head = body(m, p.azure, [0, 1.536, 0.026], [0.592, 0.49, 0.494], 0.693);
  face(m, head, 1.614, 0.231, 1, 'stern');
  body(m, p.sky, [0, 1.371, 0.476], [0.392, 0.203, 0.179], 0.666);
  for (const s of sides) {
    m.ell(p.navy, s * 0.121, 1.371, 0.647, 0.027, 0.021, 0.021);
    horn(m, s * 0.387, 1.793, 0.002, s * 0.877);
    shape(
      m,
      p.azure,
      [
        [s * 0.266, 0.693, -0.009, 0.155],
        [s * 0.698, 0.884, 0, 0.125],
        [s * 0.8, 1.218, 0.089, 0.107],
      ],
      true,
    );
    m.ell(p.navy, s * 0.797, 1.241, 0.1, 0.127, 0.146, 0.133);
    maple(m, 0.823 * s, 1.342, 0.047, fire ? 1.282 : 1, fire);
    maple(m, 0.522 * s, 1.567, -0.252, 0.773, fire);
    if (fire) {
      maple(m, 0.762 * s, 0.304, 0.174, 0.56, true);
      glint(m, s * 0.972, 1.933, 0.089, 0.071);
      flame(m, s * 0.813, 1.656, 0.017, 0.703);
    }
  }
  crown(m, 1.987, 0.25);
  return m;
}
export const hiroshima: Builders = {
  'hiroshima-kasaneyakin': () => okonomi(false),
  'hiroshima-teppan-double': () => okonomi(true),
  'hiroshima-kakigaran': () => oyster(false),
  'hiroshima-kakigara-don': () => oyster(true),
  'hiroshima-iwabashigame': () => bridgeTurtle(false),
  'hiroshima-onbashigame': () => bridgeTurtle(true),
  'hiroshima-boss-momiji-ryu': () => momiji(false),
  'hiroshima-boss-momiji-ryu.p0': () => momiji(true),
};
