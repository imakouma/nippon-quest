import { sculpt, p, sides, blossom, cos, sin, tau } from './parts';

function clam(castle: boolean) {
  const { m, head, band, ell, rod, block, feet } = sculpt();
  feet(p.sand, 0.292, 0.731);
  head(p.beige, 0, 0.712, 0, 0.716, 0.486, 0.564, castle, -0.025, 0.98);
  ell(p.sand, 0, 0.396, 0, 0.693, 0.151, 0.496);
  for (let j = 0; j < 5; j++) {
    const w = 0.657 - 0.094 * j;
    ell(p.beige, 0, 0.885 + 0.114 * j, -0.059, w, 0.189, w * 0.817);
    for (let k = 0; k < 10; k++) {
      const a = (k * tau) / 10 + 0.245 * (j % 2);
      ell(p.tan, w * sin(a), 0.895 + 0.117 * j, -0.065 + w * 0.821 * cos(a), 0.049, 0.029, 0.037);
    }
  }
  for (const s of sides) {
    ell(p.azure, s * 0.716, 0.554, 0, 0.222, 0.1, 0.205, 0, 0.142 * s, s * 0.51);
    ell(p.sky, s * 0.756, 0.566, 0.101, 0.195, 0.051, 0.118, 0, 0.142 * s, s * 0.51);
  }
  if (castle) {
    band(p.sky, 1.617, 0.138, 0.285, 0.064);
    for (let j = 0; j < 3; j++) {
      block(j % 2 ? p.sky : p.ice, 0, 1.862 + 0.205 * j, 0, 0.266 - 0.047 * j, 0.109, 0.159);
      block(p.azure, 0, 1.931 + 0.205 * j, 0, 0.332 - 0.047 * j, 0.042, 0.243);
    }
    rod(p.ice, [0, 2.351, 0], [0, 2.515, 0], 0.147, 0.017, 4);
  }
  return m;
}
function pearl(princess: boolean) {
  const { m, head, ell, rod, gem } = sculpt();
  const z = princess ? 0.091 : 0;
  head(p.sand, 0, 0.625, z, 0.572, 0.461, 0.43, false, -0.019, 0.808, 0.69);
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.291;
    ell(
      j % 2 ? p.sand : p.tan,
      0.499 * sin(a),
      0.95 + 0.465 * cos(a),
      -0.116,
      0.168,
      0.534,
      0.147,
      -0.315,
      0,
      -a,
    );
    if (princess)
      ell(p.beige, 0.477 * sin(a), 0.291 - 0.106 * cos(a), -0.061, 0.151, 0.31, 0.132, 0.48, 0, -a);
  }
  ell(p.ice, 0, 1.146, 0.434, princess ? 0.302 : 0.208, princess ? 0.302 : 0.208, princess ? 0.302 : 0.208);
  ell(p.white, -0.083, 1.218, princess ? 0.693 : 0.616, 0.063, 0.061, 0.023);
  if (princess)
    for (const s of sides) {
      rod(p.ochre, [0, 1.106, 0.376], [s * 0.699, 1.417, 0.061], 0.02);
      gem(0.688 * s, 1.419, 0.082, 0.093, p.ice);
      ell(p.sand, 0.572 * s, 0.552, 0.065, 0.104, 0.268, 0.136, 0, 0, -s * 0.584);
    }
  return m;
}
function hotPot(simmering: boolean) {
  const { m, head, band, ell, loop, flame } = sculpt();
  const y = simmering ? 1.57 : 1.188;
  head(p.brown, 0, 0.739, 0, 0.69, 0.516, 0.688, simmering, 0, 0.976, 0.719);
  band(p.bark, 0.335, 0.466, 0.171, 0.512);
  band(p.tan, 1.102, 0.773, 0.111);
  band(p.apricot, 1.149, 0.713, 0.038);
  ell(p.beige, 0, y, 0, 0.739, 0.273, 0.728);
  band(p.brown, y, 0.768, 0.087);
  band(p.hairBrown, y + 0.315, 0.129, 0.176, 0.16);
  for (const s of sides) {
    loop(p.brown, 0.688 * s, 0.962, 0, 0.208, 0.166, 0.058, true);
    if (simmering) {
      for (let i = 0; i < 3; i++) flame((0.16 + i * 0.159) * s, 0.118, 0.263, 0.105);
      ell(p.leaf, 0.319 * s, 1.197, 0.118, 0.171, 0.082, 0.119);
    }
    ell(p.cloud, 0.511 * s, y + 0.317, -0.171, 0.082, 0.176, 0.083, 0, 0, -s * 0.523);
  }
  if (!simmering) for (let i = -1; i <= 1; i++) flame(0.134 * i, y + 0.371, 0.01, i === 0 ? 0.117 : 0.072);
  return m;
}
function armor() {
  const { m, head, ell, rod, loop, band } = sculpt();
  ell(p.paper, 0, 0.59, 0, 0.683, 0.528, 0.524);
  head(p.sand, 0, 1.146, 0.047, 0.624, 0.461, 0.513, true, 0.026, 1.041);
  for (const s of sides) {
    ell(p.sky, 0.241 * s, 1.568, 0, 0.105, 0.352, 0.138, 0, 0, -s * 0.662);
    ell(p.azure, 0.261 * s, 0.205, 0.017, 0.116, 0.358, 0.269, 0, 0, -s * 1.007);
    ell(p.sky, 0.631 * s, 0.852, 0, 0.159, 0.278, 0.152, 0, 0, -s * 0.731);
    for (let j = 0; j < 3; j++)
      ell(p.cloud, s * (0.317 + 0.103 * j), 0.447 + 0.061 * j, 0.416 - 0.046 * j, 0.058, 0.036, 0.039);
  }
  ell(p.orange, 0, 0.673, 0.464, 0.226, 0.204, 0.084);
  band(p.blue, 1.427, 0.515, 0.086);
  ell(p.tan, 0.701, 0.751, 0.402, 0.318, 0.354, 0.11);
  loop(p.brown, 0.701, 0.751, 0.461, 0.307, 0.336, 0.041, true);
  for (let i = -1; i <= 1; i++)
    rod(p.sand, [0.701 + i * 0.127, 0.507, 0.511], [0.701 + i * 0.127, 0.998, 0.511], 0.026);
  return m;
}
function grebe(surfing: boolean) {
  const { m, ell, head, rod, loop, surf } = sculpt();
  if (surfing) surf(0.983);
  else
    for (let i = 0; i < 3; i++)
      loop(i % 2 ? p.brown : p.tan, 0, 0.097 + i * 0.064, 0, 0.591 + i * 0.066, 0.535, 0.06);
  ell(p.brown, 0, 0.664, 0, 0.624, 0.496, 0.508);
  ell(p.sand, 0, 0.592, 0.197, 0.479, 0.386, 0.387);
  head(p.bark, 0, 1.198, 0.036, 0.527, 0.531, 0.451, surfing, 0.061, 0.941);
  rod(p.gold, [0, 1.148, 0.448], [0, 1.103, 0.668], 0.111, 0.077);
  rod(p.bark, [0, 1.103, 0.668], [0, 1.071, 0.802], 0.077, 0.004);
  for (const s of sides) {
    ell(p.brick, 0.266 * s, 1.102, 0.404, 0.164, 0.124, 0.089);
    for (let j = 0; j < 3; j++) {
      ell(
        j === 2 ? p.brown : p.paper,
        s * (0.581 + 0.108 * j),
        0.776 + (surfing ? 0.178 : 0.023) * j,
        0.014 - 0.11 * j,
        0.107,
        surfing ? 0.469 : 0.281,
        0.164,
        0,
        0,
        -s * (surfing ? 0.702 : 1.028),
      );
    }
    ell(p.brown, s * 0.109, 0.711, -0.459, 0.107, 0.308, 0.136, -0.826, 0, 0.39 * s);
  }
  return m;
}
function ibuki(snow: boolean) {
  const { m, head, ell, rod, feet } = sculpt();
  feet(p.slate, 0.439, 0.941);
  head(p.leaf, 0, 0.839, 0, 0.742, 0.546, 0.641, false, -0.038, 1.05, 0.864);
  rod(p.green, [0, 0.235, 0], [0, 0.573, 0], 0.864, 0.699, 10);
  rod(p.green, [0, 1.066, 0], [0, 1.657, 0], 0.616, 0.162, 12);
  if (snow) rod(p.white, [0, 1.333, 0], [0, 1.791, 0], 0.449, 0.088, 12);
  for (let j = 0; j < 8; j++) {
    const a = (tau * j) / 8;
    blossom(
      m,
      (snow ? 0.485 : 0.17) * sin(a),
      snow ? 1.259 : 1.604,
      (snow ? 0.481 : 0.169) * cos(a),
      0.127,
      j % 2 ? p.red : p.white,
    );
  }
  if (snow)
    for (const s of sides) {
      ell(p.gray, s * 0.66, 0.621, 0.027, 0.216, 0.289, 0.226, 0, 0, s * 0.407);
      for (let j = 0; j < 3; j++)
        ell(p.paper, s * (0.474 + 0.169 * j), 1.039 + 0.062 * sin(j * 2), 0.156, 0.197, 0.139, 0.201);
    }
  return m;
}
function ramie(princess: boolean) {
  const { m, head, block, rod, ell, band } = sculpt();
  if (princess) {
    band(p.paper, 0.417, 0.629, 0.681, 0.421);
    band(p.cloud, 0.257, 0.616, 0.074);
    band(p.gold, 0.655, 0.493, 0.138);
    ell(p.white, 0, 1.41, 0, 0.568, 0.422, 0.527);
    for (const s of sides) block(p.cloud, s * 0.563, 0.681, 0.021, 0.174, 0.273, 0.23, 0.641);
  }
  const skin = head(
    p.paper,
    0,
    princess ? 1.114 : 0.798,
    0,
    0.683,
    princess ? 0.459 : 0.727,
    0.496,
    princess,
    0.023,
    0.956,
    0.473,
  );
  for (const s of sides) {
    rod(p.gold, [0.645 * s, princess ? 0.736 : 0.368, 0], [0.645 * s, princess ? 1.386 : 1.271, 0], 0.098);
    if (princess) blossom(m, 0.267 * s, 1.511, 0.382, 0.134, p.gold);
  }
  if (!princess) {
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.237;
      for (const s of sides) {
        const y = 0.787 + s * 0.375;
        block(p.cloud, x, y, skin(x, y), 0.113, 0.025, 0.011);
        block(p.silver, x, y, skin(x, y), 0.017, 0.131, 0.013);
      }
    }
  } else for (const s of sides) ell(p.gold, 0.145 * s, 0.661, -0.481, 0.268, 0.13, 0.092, 0, 0, -0.415 * s);
  return m;
}
export const lake = {
  'mie-kuwanaguri': () => clam(false),
  'mie-shinkirou-gai': () => clam(true),
  'mie-akoyan': () => pearl(false),
  'mie-shinju-hime': () => pearl(true),
  'mie-donabee': () => hotPot(false),
  'mie-gutsugutsu-don': () => hotPot(true),
  'shiga-funazushi-maru': armor,
  'shiga-tsuburin': () => grebe(false),
  'shiga-naminori-tsuburi': () => grebe(true),
  'shiga-ibukikko': () => ibuki(false),
  'shiga-ibuki-no-oyama': () => ibuki(true),
  'shiga-asanunon': () => ramie(false),
  'shiga-jofu-hime': () => ramie(true),
};
