import {
  p,
  model,
  body,
  head,
  eyes,
  crown,
  band,
  pipe,
  sides,
  circle,
  leaf,
  boots,
  sprout,
  type Vec,
} from './parts';

function mango() {
  const m = model();
  const skin = head(m, p.red, [0, 0.855, 0], [0.676, 0.756, 0.632], true, 0.918, 0.213, 0.966);
  for (const s of sides) {
    leaf(m, p.green, [0.565 * s, 0.751, 0], [1.019 * s, 1.422, -0.166], 0.213);
    leaf(m, p.leaf, [0.549 * s, 0.867, -0.097], [0.826 * s, 1.605, -0.252], 0.113);
  }
  for (const y of [0.211, 0.358, 0.501]) band(m, p.paper, y, skin(0, y) * 1.069, skin(0, y), 0.018);
  circle(13, (_, __, a) => {
    for (const s of sides)
      pipe(
        m,
        p.paper,
        Array.from({ length: 8 }, (_, j): Vec => {
          const y = 0.173 + j * 0.051,
            r = skin(0, y);
          return [r * 1.077 * Math.sin(a + j * 0.076 * s), y, r * 1.009 * Math.cos(a + j * 0.076 * s)];
        }),
        0.014,
      );
  });
  m.rod(p.brown, [0, 1.546, 0.047], [0.077, 1.771, -0.013], 0.062, 0.041);
  sprout(m, 0, 1.577, -0.066, -0.745);
  band(m, p.gold, 1.866, 0.57, 0.57, 0.045);
  return m;
}
function chicken(big: boolean) {
  const m = model();
  boots(m, p.amber, 0.281, 0.784);
  body(m, p.orange, [0, 0.689, 0], [0.649, 0.534, 0.607], 0.878);
  const y = big ? 1.32 : 1.053;
  const skin = body(m, p.orange, [0, y, 0.129], [0.441, 0.447, 0.44], 0.894);
  if (big) eyes(m, skin, y, 0.17, 0.814);
  else for (const s of sides) m.ell(p.ink, 0.179 * s, y, 0.551, 0.045, 0.076, 0.034);
  m.rod(p.gold, [0, y - 0.106, 0.51], [0, y - 0.149, 0.791], 0.137, 0.005, 5);
  for (const s of sides) {
    m.ell(p.apricot, 0.239 * s, y - 0.098, 0.485, 0.066, 0.043, 0.054);
    m.part(5);
    m.ell(p.orange, s * 0.616, 0.691, 0.125, 0.329, 0.153, 0.192, 0, 0, big ? 0.366 * s : -0.542 * s);
    for (let i = 0; i < 3; i++)
      m.ell(
        p.sand,
        s * (0.769 + i * 0.038),
        0.517 + 0.11 * i,
        0.151,
        0.158,
        0.081,
        0.114,
        0,
        0,
        big ? 0.562 * s : -0.299 * s,
      );
    m.part(15);
    if (big)
      for (let i = 0; i < 3; i++)
        leaf(
          m,
          i % 2 ? p.green : p.teal,
          [0, 0.496, -0.311],
          [s * (0.505 + 0.183 * i), 1.439 + 0.109 * i, -0.645],
          0.169,
        );
    m.part(0);
  }
  const h = y + (big ? -0.238 : 0.315);
  circle(11, (x, z, _, i) => {
    m.ell(p.paper, x * 0.413, h, 0.091 + z * 0.36, 0.151, 0.122 + 0.038 * (i % 2), 0.137);
    m.ell(i % 2 ? p.leaf : p.gold, x * 0.545, h + 0.062, 0.091 + z * 0.48, 0.029, 0.043, 0.041);
  });
  if (!big) m.ell(p.paper, 0, y + 0.396, 0.103, 0.443, 0.182, 0.397);
  else m.ell(p.red, 0, y - 0.212, 0.591, 0.06, 0.109, 0.061);
  for (let i = -1; i < 2; i++)
    m.ell(
      p.red,
      i * 0.117,
      y + 0.476 + 0.043 * (1 - Math.abs(i)),
      0.129,
      0.115,
      big ? 0.246 : 0.161,
      0.138,
      0,
      0,
      -i * 0.311,
    );
  return m;
}
function pony(wind: boolean) {
  const m = model();
  body(m, p.brown, [0, 0.727, -0.207], [0.564, 0.517, 0.827], 0.832);
  m.ell(p.tan, 0, 0.698, 0.326, 0.387, 0.43, 0.348);
  for (const s of sides)
    for (const t of sides) {
      const x = s * 0.334,
        z = -0.211 + t * 0.496;
      m.part(t > 0 ? 12 : 11);
      m.rod(p.brown, [x, 0.111, z], [x * 0.942, 0.664, z], 0.106, 0.156);
      m.ell(p.bark, x, 0.116, z + 0.021, 0.142, 0.127, 0.189);
      if (wind) m.ell(p.cloud, x + s * 0.116, 0.104, z - 0.061, 0.154, 0.086, 0.127);
      m.part(0);
    }
  const skin = body(m, p.brown, [0, 1.309, 0.316], [0.541, 0.593, 0.535], 0.749);
  if (wind) eyes(m, skin, 1.361, 0.242, 0.917);
  else
    for (const s of sides) {
      m.ell(p.ink, s * 0.229, 1.356, 0.826, 0.071, 0.106, 0.044);
      m.ell(p.white, s * 0.241, 1.411, 0.86, 0.023, 0.028, 0.019);
    }
  m.ell(p.sand, 0, 1.103, 0.786, 0.362, 0.223, 0.229);
  for (const s of sides) {
    m.ell(p.bark, s * 0.144, 1.124, 0.995, 0.043, 0.037, 0.027);
    m.ell(p.brown, s * 0.341, 1.812, 0.239, 0.131, 0.244, 0.115, 0, 0, -s * 0.296);
    m.ell(p.tan, s * 0.355, 1.854, 0.332, 0.063, 0.142, 0.026, 0, 0, -s * 0.296);
    if (!wind) sprout(m, 0.506 * s, 0.011, 0.119, s * 0.46);
  }
  m.ell(p.beige, 0, 1.476, 0.819, 0.064, 0.221, 0.042);
  for (let i = 0; i < 7; i++) {
    const t = i * 0.175;
    m.ell(
      p.night,
      wind ? -0.24 - t * 0.531 : 0,
      1.809 - 0.459 * t,
      0.445 - t,
      0.277,
      0.158,
      0.314,
      -0.291,
      wind ? 0.548 : 0,
      -0.316,
    );
  }
  for (const s of sides) m.ell(p.night, s * 0.176, 1.692, 0.677, 0.103, 0.243, 0.144, 0, 0, -0.539 * s);
  m.part(15);
  pipe(
    m,
    p.night,
    [
      [0, 0.988, -0.676],
      [0.284, 0.919, -1.071],
      [wind ? 0.717 : 0.459, 0.594, -1.151],
      [wind ? 1.007 : 0.249, wind ? 0.789 : 0.355, -1.29],
    ],
    0.168,
    0.028,
  );
  m.part(0);
  return m;
}
function hyuga(leader: boolean) {
  const m = model();
  boots(m, p.cream, 0.226, 0.976);
  m.ell(p.paper, 0, 0.678, -0.025, 0.66, 0.492, 0.631);
  head(m, p.yellow, [0, 0.934, 0], [0.719, 0.639, 0.685], leader, 0.973, 0.238, 0.99);
  for (const s of sides) {
    sprout(m, 0, 1.486, 0.038, s * 1.024);
    m.ell(p.cream, s * 0.681, 0.703, 0.026, 0.174, 0.122, 0.146);
    if (leader) {
      leaf(m, p.green, [s * 0.335, 1.231, -0.306], [s * 0.998, 0.27, -0.471], 0.342);
      m.ell(p.vermilion, 0.107 * s, 1.383, 0.459, 0.144, 0.077, 0.074, 0, 0, -s * 0.475);
    }
  }
  if (leader) band(m, p.leaf, 0.534, 0.589, 0.531, 0.044);
  else band(m, p.paper, 0.51, 0.616, 0.591, 0.052);
  return m;
}
function gorge(flood: boolean) {
  const m = model();
  const skin = body(m, p.slate, [0, 1.198, 0.032], [0.534, 0.558, 0.43], 0.367);
  eyes(m, skin, 1.261, 0.224, 0.923);
  m.rod(p.night, [-0.189, 1.086, 0.467], [0.189, 1.086, 0.467], 0.019);
  for (const s of sides) {
    body(m, p.slate, [s * 0.32, 0.189, 0], [0.246, 0.193, 0.339], 0.341);
    for (let i = 0; i < 3; i++) {
      const x = s * (0.577 + i * 0.159);
      m.rod(i % 2 ? p.gray : p.slate, [x, 0.266, -0.059], [x, 1.486 - 0.153 * i, -0.059], 0.263, 0.251, 6);
      m.ell(p.green, x, 1.466 - 0.152 * i, -0.068, 0.18, 0.096, 0.222);
    }
    m.rod(p.brown, [s * 0.718, 1.254, 0], [s * 0.784, 1.622, -0.031], 0.039);
    for (let j = 0; j < 2; j++)
      m.rod(
        p.leaf,
        [s * 0.783, 1.466 + 0.156 * j, -0.031],
        [s * 0.783, 1.797 + 0.127 * j, -0.031],
        0.178 - 0.062 * j,
        0.001,
        8,
      );
    for (let i = 0; i < (flood ? 5 : 3); i++) {
      const x = (0.628 + 0.097 * i) * s;
      pipe(
        m,
        i % 2 ? p.ice : flood ? p.blue : p.sky,
        [
          [x, 1.305, -0.193],
          [x * 1.079, 1.268 - 0.107 * i, 0.223],
          [x * 1.12, 1.17 - 0.107 * i, 0.296],
          [x * 1.154, 0.23, 0.307],
          [x * 1.239, 0.089, 0.351],
        ],
        flood ? 0.101 : 0.081,
      );
      m.ell(p.ice, x * 1.235, 0.103, 0.351, 0.168, flood ? 0.144 : 0.074, 0.224);
    }
  }
  for (let i = -3; i <= 3; i++) {
    const x = 0.176 * i;
    m.rod(
      i % 2 ? p.gray : p.slate,
      [x, 0.276, 0.015],
      [x, 0.908 - 0.026 * Math.abs(i), 0.02],
      0.208,
      0.197,
      6,
    );
    if (i % 2 === 0) m.ell(p.green, x, 0.731, 0.221, 0.095, 0.084, 0.083);
  }
  crown(m, 1.733);
  return m;
}
export const miyazaki = {
  'miyazaki-kanjuku-mango': mango,
  'miyazaki-tarutaru-kokko': () => chicken(false),
  'miyazaki-nanban-ondori': () => chicken(true),
  'miyazaki-misaki-pony': () => pony(false),
  'miyazaki-misaki-tenba': () => pony(true),
  'miyazaki-hyuganattsu': () => hyuga(false),
  'miyazaki-hyuga-maru': () => hyuga(true),
  'miyazaki-boss-takachiho-no-nushi': () => gorge(false),
  'miyazaki-boss-takachiho-no-nushi.p0': () => gorge(true),
};
