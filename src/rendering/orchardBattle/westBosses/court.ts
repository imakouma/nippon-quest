import { NQ as p } from '../../palette';
import { body, face, sides, blossom } from '../aomoriParts';
import { model, type Model } from '../geometry';
import { gem, tile, loop, lathe, sash } from './parts';

const characters = {
  'fukui-lastboss-matsudaira-shungaku': ['scholar', p.indigo, p.denim, p.gold],
  'kyoto-lastboss-murasaki-shikibu': ['writer', p.indigo, p.violet, p.gold],
  'nara-lastboss-shotoku-taishi': ['regent', p.violet, p.indigo, p.gold],
  'tottori-lastboss-otomo-no-yakamochi': ['poet', p.violet, p.night, p.ochre],
  'shimane-lastboss-koizumi-yakumo': ['lecturer', p.navy, p.denim, p.red],
  'yamaguchi-lastboss-yoshida-shoin': ['teacher', p.denim, p.navy, p.silver],
  'kagawa-lastboss-hiraga-gennai': ['inventor', p.denim, p.slate, p.gold],
  'kochi-lastboss-sakamoto-ryoma': ['traveler', p.hairBlack, p.slate, p.paper],
  'nagasaki-lastboss-siebold': ['doctor', p.night, p.slate, p.red],
  'oita-lastboss-fukuzawa-yukichi': ['author', p.night, p.slate, p.ochre],
  'miyazaki-lastboss-komura-jutaro': ['diplomat', p.night, p.slate, p.gold],
  'kagoshima-lastboss-saigo-takamori': ['friend', p.navy, p.denim, p.ochre],
  'okinawa-lastboss-sho-hashi': ['king', p.red, p.brick, p.gold],
} as const;
type Style = (typeof characters)[keyof typeof characters][0];

function scroll(m: Model, x: number, y: number, z: number, c: string) {
  tile(m, p.beige, x, y, z, 0.157, 0.127, 0.042);
  for (const s of sides)
    m.rod(c, [x + s * 0.119, y - 0.15, z + 0.036], [x + s * 0.119, y + 0.15, z + 0.036], 0.024);
  for (let i = -1; i <= 1; i++) tile(m, p.brown, x + i * 0.048, y, z + 0.042, 0.008, 0.071, 0.007);
}
function costumeHead(m: Model, kind: Style, trim: string) {
  const beard = ['regent', 'lecturer', 'diplomat', 'king'].includes(kind);
  const formal = ['regent', 'poet', 'writer', 'king'].includes(kind);
  const faceSkin = body(m, p.skinLight, [0, 1.502, 0.014], [0.364, 0.355, 0.337], 0.86);
  face(
    m,
    faceSkin,
    1.524,
    0.151,
    0.67,
    ['teacher', 'poet', 'friend', 'diplomat'].includes(kind) ? 'stern' : 'calm',
  );
  for (const s of sides) {
    m.ell(p.skinMid, s * 0.348, 1.466, 0.019, 0.061, 0.099, 0.061);
    if (beard) m.ell(p.hairBrown, s * 0.074, 1.438, 0.344, 0.096, 0.027, 0.022, 0, 0, -s * 0.189);
  }
  if (beard) m.ell(p.hairBrown, 0, 1.238, 0.286, 0.081, 0.071, 0.044);
  const hair = kind === 'doctor' || kind === 'lecturer' ? p.brown : p.hairBlack;
  m.ell(hair, 0, 1.53, -0.121, 0.391, 0.359, 0.317);
  if (kind === 'writer') {
    body(m, p.hairBlack, [0, 1.102, -0.215], [0.479, 0.754, 0.303], 0.59);
    for (const s of sides) {
      m.ell(p.hairBlack, s * 0.342, 1.255, 0.066, 0.087, 0.572, 0.141, 0, 0, s * 0.093);
      m.ell(p.hairBlack, s * 0.136, 1.77, 0.176, 0.224, 0.104, 0.149, 0, 0, -s * 0.295);
    }
    tile(m, p.gold, 0, 1.87, 0, 0.149, 0.08, 0.134);
    gem(m, 0, 1.874, 0.132, 0.041);
  } else if (kind === 'king') {
    lathe(
      m,
      p.brick,
      [
        [1.696, 0.394],
        [1.91, 0.365],
        [1.928, 0.001],
      ],
      1,
      0,
      0,
      12,
    );
    for (const y of [1.712, 1.868])
      lathe(
        m,
        p.gold,
        [
          [y, 0.399],
          [y + 0.053, 0.398],
        ],
        1,
        0,
        0,
        12,
      );
    for (let i = 0; i < 12; i++)
      m.ell(
        p.gold,
        0.346 * Math.sin((i * Math.PI) / 6),
        1.926,
        0.346 * Math.cos((i * Math.PI) / 6),
        0.05,
        0.068,
        0.05,
      );
    gem(m, 0, 1.802, 0.391, 0.065);
  } else if (kind === 'diplomat') {
    m.rod(p.ink, [0, 1.766, 0], [0, 1.824, 0], 0.483, 0.481, 24);
    m.rod(p.night, [0, 1.822, 0], [0, 2.09, 0], 0.308, 0.332, 24);
    m.rod(p.slate, [0, 1.828, 0], [0, 1.886, 0], 0.322);
  } else if (formal) {
    lathe(
      m,
      p.night,
      [
        [1.729, 0.396],
        [1.792, 0.39],
        [1.833, 0.21],
        [2.065, 0.134],
        [2.083, 0.001],
      ],
      0.94,
    );
    if (kind === 'poet') m.ell(p.ink, 0, 1.938, -0.238, 0.055, 0.241, 0.053, 0.91);
    else for (let j = 0; j < 3; j++) m.ell(p.slate, (j - 1) * 0.086, 1.922, 0.137, 0.016, 0.13, 0.026);
  } else {
    m.ell(hair, 0, 1.762, -0.011, 0.376, 0.175, 0.355);
    if (kind === 'doctor' || kind === 'lecturer') {
      for (const s of sides)
        for (let j = 0; j < 3; j++)
          m.ell(hair, s * (0.317 - 0.008 * j), 1.582 + j * 0.087, -0.022, 0.122, 0.141, 0.189);
      m.ell(hair, -0.103, 1.779, 0.217, 0.269, 0.117, 0.109, 0.06, 0.17, 0.239);
    } else if (kind === 'traveler') {
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6;
        m.ell(
          hair,
          0.302 * Math.sin(a),
          1.738 + 0.043 * Math.cos(5 * a),
          0.271 * Math.cos(a),
          0.128,
          0.143,
          0.121,
        );
      }
      m.ell(hair, 0, 1.894, -0.208, 0.168, 0.135, 0.206);
    } else if (kind === 'author') {
      tile(m, hair, 0, 1.815, -0.012, 0.35, 0.139, 0.326, 0.46);
      for (const s of sides) m.ell(hair, s * 0.312, 1.686, 0.028, 0.081, 0.188, 0.231);
    } else if (kind !== 'friend') {
      m.ell(hair, 0, 1.94, -0.057, 0.147, 0.086, 0.175);
      m.ell(trim, 0, 1.901, 0.042, 0.083, 0.019, 0.082);
    }
  }
}
export function court(id: string) {
  if (!Object.hasOwn(characters, id)) return;
  const [kind, c, hem, trim] = characters[id as keyof typeof characters];
  const m = model();
  const long = ['writer', 'poet', 'regent', 'king', 'lecturer'].includes(kind);
  const western = ['lecturer', 'diplomat', 'doctor'].includes(kind);
  const waist = long ? 0.55 : 0.692;
  m.part(11);
  for (const s of sides) {
    m.rod(hem, [s * 0.221, 0.111, 0], [s * 0.17, 0.682, 0], 0.118, 0.151);
    tile(m, p.ink, s * 0.231, 0.079, 0.068, 0.143, 0.077, 0.19, 0.55);
    tile(m, p.paper, s * 0.231, 0.028, 0.063, 0.144, 0.024, 0.192, 0.56);
  }
  m.part(0);
  lathe(
    m,
    long ? c : hem,
    [
      [0.139, 0.001],
      [0.14, long ? 0.586 : 0.493],
      [0.206, long ? 0.565 : 0.479],
      [waist, 0.363],
      [waist + 0.03, 0.001],
    ],
    0.63,
  );
  if (long) {
    for (const y of [0.175, 0.26])
      lathe(
        m,
        y < 0.2 ? trim : hem,
        [
          [y, 0.598 - y * 0.15],
          [y + 0.039, 0.592 - y * 0.15],
        ],
        0.631,
      );
  } else {
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.297;
      m.rod(
        p.gray,
        [Math.sin(a) * 0.491, 0.162, Math.cos(a) * 0.308],
        [Math.sin(a) * 0.369, waist - 0.062, Math.cos(a) * 0.235],
        0.013,
        0.009,
        6,
      );
    }
  }
  tile(m, c, 0, 0.914, 0, 0.377, 0.348, 0.246, 0.68);
  if (western) tile(m, p.paper, 0, 1.021, 0.223, 0.143, 0.207, 0.039, 0.52);
  for (const s of sides) {
    m.rod(western ? hem : p.paper, [s * 0.221, 1.218, 0.176], [-s * 0.034, 0.906, 0.283], 0.051, 0.022, 9);
    const width = long ? 0.205 : 0.142;
    m.part(13);
    m.rod(c, [s * 0.338, 1.114, 0], [s * 0.48, 0.668, 0.071], width * 0.72, width, 14);
    m.ell(c, s * 0.35, 1.083, 0.01, width * 0.847, 0.136, 0.141);
    m.rod(long ? trim : hem, [s * 0.471, 0.698, 0.068], [s * 0.492, 0.628, 0.077], width * 1.017, width);
    m.part(14);
    m.ell(p.skinLight, s * 0.492, 0.599, 0.103, 0.086, 0.091, 0.093);
    if (long && kind !== 'lecturer') {
      m.ell(c, s * 0.487, 0.581, 0, 0.193, 0.264, 0.196);
      for (const y of [0.472, 0.537]) m.ell(trim, s * 0.495, y, 0.021, 0.195, 0.024, 0.197);
      blossom(m, s * 0.504, 0.672, 0.18, 0.054, p.cream);
    }
    m.part(0);
  }
  if (!western)
    sash(
      m,
      kind === 'friend' ? p.ochre : kind === 'poet' || kind === 'inventor' ? p.red : trim,
      waist + 0.027,
      0.404,
      0.276,
    );
  else for (let j = 0; j < 3; j++) m.ell(p.gold, 0, 0.673 + j * 0.105, 0.251, 0.023, 0.023, 0.021);
  costumeHead(m, kind, trim);
  switch (kind) {
    case 'writer':
      m.part(14);
      m.rod(p.brown, [-0.495, 0.62, 0.25], [-0.495, 1.326, 0.25], 0.033);
      m.rod(p.paper, [-0.495, 1.32, 0.25], [-0.495, 1.469, 0.25], 0.047, 0.003);
      for (let j = 0; j <= 6; j++) {
        const a = -0.83 + 0.277 * j;
        m.rod(
          p.gold,
          [0.483, 0.623, 0.274],
          [0.483 + 0.244 * Math.sin(a), 0.623 + 0.244 * Math.cos(a), 0.28],
          0.014,
          0.054,
          6,
        );
      }
      m.part(0);
      break;
    case 'teacher':
    case 'lecturer':
    case 'author':
    case 'diplomat':
      m.part(14);
      scroll(m, kind === 'teacher' ? -0.483 : 0.483, 0.718, 0.269, kind === 'author' ? p.red : p.ochre);
      m.part(0);
      if (kind === 'lecturer') {
        m.part(14);
        for (let j = 0; j < 3; j++)
          tile(m, j === 1 ? p.ochre : p.red, -0.468, 0.709 + j * 0.075, 0.231, 0.139, 0.037, 0.093);
        m.part(0);
        for (const s of sides) loop(m, p.brown, s * 0.15, 1.523, 0.357, 0.106, 0.012);
        m.rod(p.brown, [-0.061, 1.521, 0.372], [0.061, 1.521, 0.372], 0.011);
      }
      if (kind === 'teacher') {
        m.part(14);
        m.rod(p.brown, [0.531, 0.117, 0.245], [0.531, 1.418, 0.245], 0.026);
        gem(m, 0.531, 1.43, 0.235, 0.084, p.lavender);
        m.part(0);
      }
      if (kind === 'author') {
        m.part(14);
        for (let j = 0; j < 6; j++)
          m.ell(
            p.leaf,
            -0.491 + Math.sin(j) * 0.116,
            0.761 + Math.cos(j) * 0.098,
            0.253,
            0.066,
            0.149,
            0.038,
            0,
            0,
            -Math.sin(j) * 0.86,
          );
        m.part(0);
      }
      break;
    case 'doctor':
      for (const s of sides) m.ell(p.red, s * 0.071, 1.136, 0.298, 0.084, 0.049, 0.028, 0, 0, s * 0.43);
      m.ell(p.lavender, 0.372, 1.097, 0.171, 0.055, 0.178, 0.045, 0, 0, -0.52);
      break;
    case 'king':
    case 'poet':
    case 'regent':
      for (const s of sides)
        for (let j = 0; j < 3; j++) blossom(m, s * (0.119 + j * 0.119), 0.35, 0.352 - 0.043 * j, 0.041, trim);
      gem(m, 0, 0.91, 0.282, 0.074, p.gold);
      break;
    case 'friend':
      // His small companion has its own ears, muzzle and paws.
      m.part(14);
      for (const s of sides) {
        m.ell(p.tan, 0.492 + 0.105 * s, 0.867, 0.242, 0.069, 0.106, 0.064, 0, 0, -s * 0.38);
        m.ell(p.beige, 0.492 + 0.063 * s, 0.344, 0.282, 0.051, 0.059, 0.078);
      }
      m.ell(p.tan, 0.492, 0.505, 0.259, 0.147, 0.206, 0.159);
      m.ell(p.sand, 0.492, 0.763, 0.241, 0.187, 0.171, 0.16);
      m.ell(p.cream, 0.492, 0.708, 0.388, 0.099, 0.062, 0.058);
      m.ell(p.ink, 0.492, 0.73, 0.438, 0.03, 0.024, 0.022);
      for (const s of sides) m.ell(p.ink, 0.492 + s * 0.065, 0.793, 0.389, 0.017, 0.025, 0.019);
      m.part(0);
      break;
    case 'inventor':
      m.part(14);
      loop(m, p.gold, 0.462, 0.84, 0.264, 0.131, 0.017);
      gem(m, 0.462, 0.84, 0.27, 0.056, p.aqua);
      m.part(0);
      break;
    case 'scholar':
    case 'traveler':
      for (const s of sides)
        blossom(m, s * 0.315, 1.005, 0.16, 0.063, kind === 'traveler' ? p.paper : p.gold);
  }
  return m;
}
