import { NQ as p } from '../../palette';
import { body, boots, face, sides, blossom } from '../aomoriParts';
import { model } from '../geometry';
import { shape, turnFrom } from '../heroShape';
import { crown, lathe, loop, sash, tile } from './parts';

function lion() {
  const m = model();
  boots(m, p.night, 0.409);
  tile(m, p.green, 0, 0.532, 0, 0.711, 0.321, 0.558, 0.56);
  for (let i = 0; i < 11; i++) {
    const a = (i * Math.PI * 2) / 11;
    m.ell(p.leaf, 0.661 * Math.sin(a), 0.426, 0.493 * Math.cos(a), 0.177, 0.187, 0.148);
    m.ell(p.cream, 0.758 * Math.sin(a), 0.416, 0.601 * Math.cos(a), 0.036, 0.043, 0.028);
  }
  tile(m, p.night, 0, 1.119, -0.089, 0.749, 0.525, 0.567, 0.688);
  const mask = tile(m, p.red, 0, 1.186, 0.189, 0.719, 0.371, 0.454, 0.526);
  face(m, mask, 1.256, 0.378, 1.052, 'stern');
  tile(m, p.brick, 0, 0.937, 0.592, 0.615, 0.135, 0.074);
  for (let i = -6; i <= 6; i++) {
    for (const s of sides) tile(m, p.paper, i * 0.085, 0.94 + 0.055 * s, 0.663, 0.038, 0.041, 0.025);
  }
  for (const s of sides) {
    m.ell(p.vermilion, s * 0.097, 1.121, 0.649, 0.119, 0.104, 0.077);
    m.ell(p.brick, s * 0.079, 1.114, 0.723, 0.038, 0.041, 0.019);
    m.ell(p.ochre, s * 0.573, 1.514, 0.039, 0.139, 0.204, 0.133, 0, 0, -s * 0.41);
    for (let j = 0; j < 4; j++) m.ell(p.hairBlack, s * 0.635, 1.416 - j * 0.159, -0.256, 0.186, 0.169, 0.169);
    m.rod(p.gold, [s * 0.298, 1.406, 0.616], [s * 0.494, 1.459, 0.542], 0.036, 0.027);
  }
  crown(m, 1.622);
  return m;
}
function dancer(naruko: boolean) {
  const m = model();
  boots(m, p.brown, 0.272, 1.11);
  tile(m, p.navy, 0, 0.433, 0, 0.373, 0.209, 0.281, 0.57);
  tile(m, naruko ? p.red : p.navy, 0, 0.767, 0, 0.448, 0.284, 0.311, 0.5);
  for (const s of sides) m.rod(p.paper, [0.29 * s, 1.013, 0.159], [0.041 * s, 0.698, 0.298], 0.034);
  sash(m, naruko ? p.gold : p.red, 0.612, 0.466, 0.327);
  const head = body(m, p.skinLight, [0, 1.273, 0], [0.436, 0.373, 0.369], 0.677);
  face(m, head, 1.286, 0.189, 0.933, naruko ? 'smile' : 'calm');
  if (naruko) {
    m.ell(p.hairBlack, 0, 1.359, -0.177, 0.471, 0.371, 0.302);
    m.ell(p.brown, 0, 1.565, 0.011, 0.526, 0.087, 0.397);
  } else {
    lathe(
      m,
      p.brown,
      [
        [1.507, 0.001],
        [1.516, 0.639],
        [1.597, 0.568],
        [1.741, 0.258],
        [1.741, 0.001],
      ],
      0.862,
    );
    loop(m, p.tan, 0, 1.579, 0, 0.553, 0.026, 'y', 0.469);
  }
  crown(m, naruko ? 1.618 : 1.718, 0.205);
  m.part(6);
  for (const s of sides) {
    m.rod(naruko ? p.skinMid : p.navy, [s * 0.363, 0.854, 0], [s * 0.716, 1.273, 0.063], 0.109, 0.096);
    m.rod(naruko ? p.skinLight : p.denim, [s * 0.716, 1.256, 0.062], [s * 0.734, 1.482, 0.118], 0.092, 0.073);
    m.ell(p.skinLight, s * 0.733, 1.497, 0.155, 0.091, 0.099, 0.097);
    if (naruko) {
      tile(m, p.sand, s * 0.738, 1.661, 0.159, 0.093, 0.138, 0.051);
      for (let j = -1; j <= 1; j++)
        tile(m, j === 0 ? p.red : p.ink, s * 0.738 + 0.054 * j, 1.668, 0.213, 0.014, 0.085, 0.012);
    } else {
      tile(m, p.brown, s * 0.732, 1.516, 0.156, 0.092, 0.168, 0.065);
      m.rod(p.red, [s * 0.794, 1.542, 0.218], [s * 0.669, 1.586, 0.226], 0.028);
      for (const d of sides) tile(m, p.tan, s * 0.728, 1.514 + d * 0.088, 0.095, 0.109, 0.036, 0.041);
    }
  }
  m.part(0);
  return m;
}
function blossomTree() {
  const m = model();
  const trunk = body(m, p.brown, [0, 0.647, 0], [0.398, 0.533, 0.329], 0.676);
  face(m, trunk, 0.727, 0.176, 0.796, 'smile');
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3 + 0.22,
      x = Math.sin(a),
      z = Math.cos(a);
    shape(
      m,
      p.brown,
      [
        [0, 0.524, 0, 0.193],
        [0.338 * x, 0.286, 0.32 * z, 0.127],
        [x * 0.697, 0.097, 0.618 * z, 0.081],
        [x * 0.776, 0.071, 0.755 * z, 0.006],
      ],
      true,
      10,
    );
    shape(
      m,
      p.bark,
      [
        [0.197 * x, 0.736, 0.161 * z, 0.081],
        [0.425 * x, 0.93, 0.417 * z, 0.114],
        [0.562 * x, 1.232, 0.49 * z, 0.081],
      ],
      true,
    );
    m.ell(j % 2 ? p.blush : p.berry, 0.44 * x, 1.209, 0.449 * z, 0.363, 0.328, 0.373);
    blossom(m, 0.714 * x, 1.224, 0.69 * z, 0.112, p.paper);
  }
  m.ell(p.blush, 0, 1.399, 0, 0.559, 0.407, 0.538);
  for (let j = 0; j < 9; j++) {
    const a = (j * Math.PI * 2) / 9;
    const t = m.vertices.length;
    blossom(m, 0, 1.494 + 0.133 * Math.sin(3 * a), 0.538, 0.118, j % 2 ? p.white : p.cream);
    turnFrom(m, t, a);
  }
  crown(m, 1.766);
  return m;
}
function sumo() {
  const m = model();
  boots(m, p.brick, 0.306, 1.25);
  m.ell(p.red, 0, 0.641, 0, 0.559, 0.543, 0.441);
  const skin = body(m, p.red, [0, 1.259, 0], [0.702, 0.551, 0.554]);
  face(m, skin, 1.301, 0.247, 1.167, 'smile');
  for (const s of sides) {
    m.part(13);
    m.ell(p.red, s * 0.545, 0.707, 0, 0.182, 0.423, 0.182, 0, 0, s * 0.554);
    m.part(14);
    m.ell(p.vermilion, s * 0.689, 0.446, 0.08, 0.161, 0.161, 0.162);
    m.part(0);
    m.ell(p.brick, s * 0.452, 1.48, 0.343, 0.094, 0.029, 0.031, 0, s * 0.559, 0.173 * s);
  }
  m.ell(p.green, 0.193, 1.741, 0, 0.231, 0.086, 0.098, 0, 0, 0.479);
  m.rod(p.bark, [0, 1.726, 0], [0.073, 1.917, 0], 0.033);
  sash(m, p.paper, 0.591, 0.593, 0.484);
  tile(m, p.indigo, 0, 0.481, 0.434, 0.281, 0.209, 0.061);
  tile(m, p.gold, 0, 0.485, 0.49, 0.218, 0.147, 0.017);
  tile(m, p.cream, 0, 0.488, 0.509, 0.159, 0.102, 0.014);
  for (let j = -3; j <= 3; j++)
    m.rod(p.gold, [j * 0.064, 0.291, 0.477], [j * 0.068, 0.183, 0.489], 0.018, 0.01);
  crown(m, 1.782, 0.192, 0.061);
  return m;
}
function brush() {
  const m = model();
  boots(m, p.navy, 0.33);
  tile(m, p.indigo, 0, 0.493, 0, 0.594, 0.26, 0.365, 0.51);
  sash(m, p.red, 0.421, 0.602, 0.402);
  const hair = body(m, p.paper, [0, 1.016, 0], [0.51, 0.544, 0.413], 0.756);
  face(m, hair, 0.938, 0.196, 0.88, 'stern');
  shape(m, p.hairBlack, [
    [0, 1.234, 0, 0.513, 0.417],
    [0, 1.456, 0, 0.418, 0.348],
    [0.016, 1.617, 0, 0.242, 0.187],
    [0.119, 1.922, 0.041, 0.01],
  ]);
  m.part(13);
  for (const s of sides) m.ell(p.indigo, s * 0.484, 0.626, 0, 0.293, 0.149, 0.176, 0, 0, s * 0.192);
  m.part(14);
  m.rod(p.brown, [0.721, 0.179, 0.081], [0.721, 1.572, 0.081], 0.044);
  m.rod(p.gold, [0.721, 1.393, 0.081], [0.721, 1.502, 0.081], 0.065);
  m.rod(p.red, [0.721, 1.501, 0.081], [0.721, 1.776, 0.081], 0.091, 0.005);
  m.ell(p.paper, 0.723, 0.694, 0.118, 0.096, 0.087, 0.081);
  m.part(0);
  crown(m, 1.274, 0.139, 0.442);
  return m;
}
function ceramic() {
  const m = model();
  lathe(m, p.tan, [
    [0.161, 0.001],
    [0.161, 0.314],
    [0.314, 0.391],
    [0.569, 0.668],
    [0.986, 0.721],
    [1.212, 0.554],
    [1.292, 0.316],
    [1.546, 0.298],
    [1.56, 0.001],
  ]);
  const pot = body(m, p.beige, [0, 0.834, 0], [0.731, 0.518, 0.73]);
  face(m, pot, 0.984, 0.226, 1.016, 'smile');
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7,
      y = 0.781 + 0.123 * Math.cos(2 * a);
    const r = 0.731 * Math.sqrt(1 - ((y - 0.834) / 0.518) ** 2);
    m.ell(i % 2 ? p.leaf : p.red, r * Math.sin(a), y, r * Math.cos(a), 0.052, 0.044, 0.042);
  }
  m.rod(p.ochre, [0, 1.46, 0], [0, 1.537, 0], 0.393);
  m.rod(p.navy, [0, 1.534, 0], [0, 1.684, 0], 0.428, 0.198);
  boots(m, p.tan, 0.208, 0.992);
  crown(m, 1.661, 0.197);
  return m;
}
function drum() {
  const m = model();
  boots(m, p.night, 0.271);
  m.rod(p.brick, [0, 0.831, -0.454], [0, 0.831, 0.435], 0.676, 0.676, 28);
  for (const s of sides) {
    m.rod(p.beige, [0, 0.831, s * 0.413], [0, 0.831, s * 0.48], 0.596, 0.597, 28);
    loop(m, p.red, 0, 0.831, s * 0.455, 0.625, 0.057);
    m.rod(p.brown, [s * 0.428, 1.22, 0.025], [s * 0.808, 1.834, 0.062], 0.041);
    m.ell(p.red, s * 0.808, 1.843, 0.057, 0.078, 0.077, 0.078);
  }
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9,
      u = Math.cos(a),
      v = Math.sin(a);
    m.ell(p.bark, 0.562 * u, 0.831 + 0.562 * v, 0.48, 0.028, 0.028, 0.018);
    m.rod(
      p.sand,
      [u * 0.682, 0.831 + v * 0.681, -0.431],
      [0.682 * Math.cos(a + 0.336), 0.831 + 0.682 * Math.sin(a + 0.336), 0.421],
      0.019,
    );
  }
  face(m, () => 0.481, 0.918, 0.209, 1.134, 'smile');
  tile(m, p.red, 0, 1.796, 0.047, 0.818, 0.041, 0.076);
  tile(m, p.gold, 0, 1.763, 0.083, 0.744, 0.022, 0.064);
  crown(m, 1.813, 0.205);
  return m;
}
export function spirits(id: string) {
  switch (id) {
    case 'toyama-midboss-gabujishi':
      return lion();
    case 'gifu-midboss-karankoron':
      return dancer(false);
    case 'nara-midboss-hitome-senbon':
      return blossomTree();
    case 'wakayama-midboss-umeboshi-yokozuna':
      return sumo();
    case 'hiroshima-midboss-fude-daisho':
      return brush();
    case 'kochi-midboss-narukomai':
      return dancer(true);
    case 'kagoshima-midboss-tsubo-musha':
      return ceramic();
    case 'okinawa-midboss-eisa-daiko':
      return drum();
  }
}
