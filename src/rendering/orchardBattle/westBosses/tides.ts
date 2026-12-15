import { NQ as p } from '../../palette';
import { body, boots, face, sides } from '../aomoriParts';
import { model, type Vec } from '../geometry';
import { shape } from '../heroShape';
import { crown, sash, tile, lathe, loop } from './parts';

function current() {
  const m = model();
  const skin = body(m, p.azure, [0, 0.807, 0], [0.641, 0.728, 0.569]);
  face(m, skin, 1.145, 0.198, 0.944, 'stern');
  m.rod(p.azure, [0, 0.058, 0], [0, 0.106, 0], 0.751, 0.682, 32);
  loop(m, p.ice, 0, 0.117, 0, 0.657, 0.043, 'y');
  const point = (a: number): Vec => {
    const r = 0.031 + a * 0.0269,
      x = r * Math.cos(a),
      y = 0.629 + r * 0.68 * Math.sin(a);
    return [x, y, skin(x, y) + 0.015];
  };
  for (let i = 0; i < 84; i++)
    m.rod(i > 76 ? p.sky : p.ice, point(i * 0.185), point((i + 1) * 0.185), 0.029, 0.029, 8);
  m.part(5);
  for (const s of sides) {
    shape(
      m,
      p.azure,
      [
        [s * 0.521, 0.728, 0, 0.115],
        [s * 0.742, 0.973, -0.029, 0.088],
        [s * 0.814, 1.294, 0.12, 0.011],
      ],
      true,
    );
    m.ell(p.ice, s * 0.814, 1.294, 0.12, 0.051, 0.068, 0.058);
    m.rod(p.ice, [s * 0.323, 1.388, 0.044], [s * 0.569, 1.575, 0.05], 0.098, 0.003, 6);
  }
  m.part(0);
  crown(m, 1.501);
  return m;
}
function carp() {
  const m = model();
  const skin = body(m, p.paper, [0, 0.941, 0], [0.497, 0.739, 0.465]);
  face(m, skin, 1.232, 0.201, 0.949, 'smile');
  m.ell(p.red, 0, 1.544, 0.193, 0.263, 0.135, 0.227);
  for (const s of sides) {
    m.ell(p.berry, s * 0.389, 1.19, 0.157, 0.109, 0.141, 0.161, 0, 0, -s * 0.342);
    m.ell(p.red, s * 0.422, 0.767, 0.181, 0.081, 0.134, 0.121);
    m.ell(p.cloud, s * 0.239, 0.235, 0.001, 0.356, 0.136, 0.092, 0, 0, -s * 0.438);
    for (let j = 0; j < 3; j++) m.ell(p.sky, s * (0.361 + 0.126 * j), 0.063, 0.015, 0.146, 0.079, 0.183);
  }
  for (let j = -2; j <= 2; j++)
    m.ell(p.vermilion, 0.082 * j, 1.093, skin(0.082 * j, 1.093), 0.048, 0.024, 0.029);
  m.part(5);
  for (const s of sides)
    for (let i = 0; i < 4; i++)
      m.ell(
        i % 2 ? p.cloud : p.paper,
        s * (0.451 + 0.071 * i),
        0.745 + 0.079 * i,
        -0.021,
        0.092,
        0.24,
        0.143,
        0.247,
        -s * 0.215,
        -s * 0.782,
      );
  m.part(0);
  crown(m, 1.649, 0.217);
  return m;
}
function heron() {
  const m = model();
  m.rod(p.tan, [0, 0.038, 0], [0, 0.124, 0], 0.727, 0.711, 24);
  loop(m, p.azure, 0, 0.129, 0, 0.665, 0.036, 'y');
  m.ell(p.paper, 0, 0.492, -0.087, 0.535, 0.347, 0.464);
  shape(m, p.paper, [
    [0, 0.522, 0.136, 0.255],
    [0.066, 0.842, 0.18, 0.147],
    [-0.023, 1.127, 0.078, 0.131],
    [0, 1.381, 0.109, 0.182],
  ]);
  const head = body(m, p.paper, [0, 1.462, 0.113], [0.295, 0.28, 0.286]);
  face(m, head, 1.497, 0.129, 0.659, 'calm');
  m.rod(p.gold, [0, 1.427, 0.368], [0, 1.344, 0.778], 0.074, 0.005, 8);
  m.part(5);
  for (const s of sides) {
    for (let j = 0; j < 5; j++) {
      m.ell(
        j === 0 ? p.cloud : p.paper,
        s * (0.401 + 0.073 * j),
        0.641 + 0.061 * j,
        -0.267 + 0.096 * j,
        0.098,
        0.299 + 0.019 * j,
        0.116,
        -0.22,
        s * 0.164,
        -s * (0.592 - 0.096 * j),
      );
    }
  }
  m.part(0);
  crown(m, 1.693, 0.167, 0.114);
  return m;
}
function banana() {
  const m = model();
  boots(m, p.navy, 0.301);
  tile(m, p.red, 0, 0.506, 0, 0.525, 0.271, 0.353, 0.633);
  sash(m, p.orange, 0.417, 0.531, 0.39);
  const head = body(m, p.yellow, [0, 1.102, 0], [0.482, 0.493, 0.408], 0.798);
  face(m, head, 1.054, 0.203, 1, 'stern');
  for (const s of sides) {
    shape(
      m,
      p.gold,
      [
        [s * 0.292, 0.768, 0.04, 0.121],
        [s * 0.575, 0.911, 0.016, 0.136],
        [s * 0.754, 1.214, 0.087, 0.108],
        [s * 0.766, 1.439, 0.153, 0.052],
      ],
      true,
    );
    m.ell(p.bark, s * 0.767, 1.439, 0.149, 0.056, 0.068, 0.061);
    shape(
      m,
      p.yellow,
      [
        [s * 0.193, 0.684, -0.106, 0.092],
        [s * 0.436, 0.957, -0.211, 0.127],
        [s * 0.561, 1.377, -0.179, 0.034],
      ],
      true,
    );
  }
  lathe(
    m,
    p.brown,
    [
      [1.325, 0.529],
      [1.351, 0.542],
      [1.435, 0.437],
      [1.544, 0.311],
      [1.565, 0.003],
    ],
    0.896,
  );
  loop(m, p.cream, 0, 1.346, 0, 0.534, 0.043, 'y', 0.47);
  for (let j = 0; j < 18; j++)
    m.ell(
      p.red,
      0.558 * Math.sin((j * Math.PI) / 9),
      1.346,
      0.488 * Math.cos((j * Math.PI) / 9),
      0.023,
      0.023,
      0.023,
    );
  crown(m, 1.552, 0.209);
  return m;
}
function squid() {
  const m = model();
  const head = body(m, p.ice, [0, 1.137, 0], [0.482, 0.578, 0.439]);
  face(m, head, 1.067, 0.188, 0.848, 'smile');
  for (const s of sides) {
    m.ell(p.sky, s * 0.406, 1.422, -0.054, 0.266, 0.176, 0.129, 0, 0, -s * 0.615);
    m.ell(p.mint, s * 0.412, 1.427, 0.027, 0.189, 0.126, 0.098, 0, 0, -s * 0.615);
    for (let i = 0; i < 3; i++) {
      const y = 1.296 + 0.093 * i,
        x = s * (0.179 + 0.056 * i);
      m.ell(i % 2 ? p.azure : p.blush, x, y, head(x, y), 0.026, 0.026, 0.023);
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      x = Math.sin(a),
      z = Math.cos(a),
      h = i % 2 ? 0.184 : 0.091;
    shape(
      m,
      p.azure,
      [
        [0.238 * x, 0.769, 0.257 * z, 0.065],
        [0.327 * x, 0.496, 0.307 * z, 0.062],
        [0.258 * x, h + 0.116, 0.359 * z, 0.053],
        [0.463 * x, h, 0.491 * z, 0.024],
      ],
      true,
      11,
    );
  }
  m.part(5);
  for (const s of sides) {
    shape(
      m,
      p.blue,
      [
        [0.378 * s, 0.804, 0, 0.063],
        [0.562 * s, 0.639, -0.062, 0.056],
        [0.686 * s, 0.818, 0.068, 0.038],
        [0.59 * s, 1.027, 0.156, 0.033],
      ],
      true,
      10,
    );
    m.ell(p.sky, 0.583 * s, 1.054, 0.171, 0.074, 0.099, 0.069);
  }
  m.part(0);
  crown(m, 1.678, 0.191);
  return m;
}
function ogre() {
  const m = model();
  boots(m, p.blue, 0.277, 0.992);
  m.ell(p.azure, 0, 0.754, 0, 0.512, 0.556, 0.414);
  m.ell(p.ink, 0, 1.363, -0.066, 0.554, 0.417, 0.454);
  const mask = body(m, p.azure, [0, 1.232, 0.083], [0.422, 0.407, 0.392]);
  face(m, mask, 1.244, 0.192, 0.819, 'stern');
  for (const s of sides) {
    m.rod(p.cream, [s * 0.288, 1.557, 0], [s * 0.487, 1.912, 0.035], 0.139, 0.004);
    m.ell(p.azure, s * 0.512, 0.712, 0.124, 0.138, 0.366, 0.141, 0, 0, s * 0.346);
    m.ell(p.blue, s * 0.628, 0.441, 0.277, 0.139, 0.129, 0.136);
    m.rod(p.cream, [0.116 * s, 1.027, 0.414], [0.128 * s, 1.113, 0.468], 0.033, 0.001);
    for (let i = 0; i < 3; i++)
      m.ell(p.paper, s * (0.429 + 0.118 * i), 0.091, 0.116, 0.164, 0.125 - 0.026 * i, 0.161);
  }
  tile(m, p.sand, 0, 0.521, 0.399, 0.533, 0.236, 0.122, 0.32);
  for (let i = -2; i <= 2; i++) {
    m.rod(p.brown, [i * 0.171 - 0.109, 0.363, 0.529], [i * 0.171 + 0.109, 0.69, 0.531], 0.014, 0.014, 7);
    m.rod(p.ochre, [i * 0.171 + 0.113, 0.38, 0.539], [i * 0.171 - 0.111, 0.692, 0.539], 0.015);
  }
  crown(m, 1.736, 0.217);
  return m;
}
export function tides(id: string) {
  switch (id) {
    case 'tokushima-midboss-uzushion':
      return current();
    case 'kagawa-midboss-ritsurin-no-nushi':
      return carp();
    case 'ehime-midboss-yuamisagi':
      return heron();
    case 'fukuoka-midboss-banana-taisho':
      return banana();
    case 'saga-midboss-toumeika':
      return squid();
    case 'miyazaki-midboss-sentaku-oni':
      return ogre();
  }
}
