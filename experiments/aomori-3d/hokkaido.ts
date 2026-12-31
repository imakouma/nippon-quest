import { CylinderGeometry, ConeGeometry } from 'three';
import { clockHouse, civic, storehouse, tower } from './hokkaidoCity';
import { hokkaidoNature } from './hokkaidoNature';
import { glass, ivory, Model, sides, silver, slate } from './model';

const timber = 0x794426,
  grass = 0x7dad42,
  water = 0x259db2,
  red = 0xc73c2f;
const spire = new ConeGeometry(0.5, 1, 8);
const pyramid = new ConeGeometry(0.5, 1, 4);
const taper = new CylinderGeometry(0.337, 0.5, 1, 12);

function beacon(id: string) {
  const m = new Model(),
    striped = id === 'notoro-light',
    cliff = id === 'cape-chikyu';
  m.oval(0x8d806d, 0, 0.283, 0, 2.21, 0.561, 1.721);
  m.oval(grass, 0, 0.463, 0, 2.024, 0.256, 1.66);
  if (id === 'soya') {
    for (const s of sides) m.beam(silver, [s * 0.858, 0.58, 0], [0, 1.973, 0], 0.236, 0.324);
    m.box(slate, 0, 0.78, 0.125, 1.233, 0.39, 0.228);
    m.box(ivory, 0, 0.816, 0.258, 0.436, 0.151, 0.036);
  } else {
    const h = cliff ? 2.128 : 2.796;
    m.part(taper, ivory, 0, 0.532 + h / 2, 0, 1.146, h, 1.146);
    if (striped) for (let i = 0; i < 3; i++) m.post(slate, 0, 0.829 + i * 0.964, 0, 1.15 - i * 0.123, 0.392);
    m.box(glass, 0, 0.908, 0.541, 0.31, 0.637, 0.132);
    m.post(slate, 0, h + 0.56, 0, 1.187, 0.147);
    m.post(0xffcf5e, 0, h + 0.892, 0, 0.675, 0.547);
    for (const s of sides)
      for (const t of sides) m.post(slate, s * 0.259, h + 0.887, t * 0.259, 0.058, 0.593);
    m.part(spire, cliff ? red : slate, 0, h + 1.348, 0, 1.014, 0.469, 1.014);
  }
  return m;
}

function fortress() {
  const m = new Model();
  m.oval(water, 0, 0.074, 0, 4.987, 0.238, 3.202);
  const star = (r: number): [number, number][] =>
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5,
        reach = r * (i % 2 ? 0.566 : 1);
      return [Math.sin(a) * reach, -Math.cos(a) * reach * 0.681];
    });
  m.deck(0x74786b, star(2.43), 0.134, 0.173);
  m.deck(grass, star(2.372), 0.307, 0.092);
  m.deck(0x507d31, star(1.739), 0.401, 0.083);
  m.box(ivory, 0, 0.686, 0, 1.018, 0.408, 0.598);
  m.box(slate, 0, 0.913, 0, 1.267, 0.146, 0.767);
  m.box(timber, 0, 0.361, 0.966, 0.392, 0.114, 1.373);
  for (const s of sides)
    for (let i = 0; i < 3; i++)
      m.oval(0xea96ad, s * (0.7 + i * 0.224), 0.52, -0.4 + i * 0.231, 0.401, 0.391, 0.359);
  return m;
}

function civicSite(id: string) {
  const m = new Model();
  m.box(0xada797, 0, 0.106, 0, 3.848, 0.212, 2.028);
  if (id === 'matsumae-castle') {
    m.part(taper, 0x7d7a73, 0, 0.484, 0, 4.16, 0.874, 2.949);
    for (let i = 0; i < 3; i++) {
      const y = 0.894 + i * 1.125,
        w = 3.033 - i * 0.623;
      m.box(ivory, 0, y + 0.392, 0, w, 0.816, w * 0.641);
      for (const side of sides)
        for (const j of [-1, 0, 1])
          m.box(slate, j * w * 0.288, y + 0.423, side * w * 0.327, 0.241, 0.369, 0.065);
      m.part(pyramid, slate, 0, y + 1.187, 0, w * 1.728, 0.961, w * 1.249).rotation.y = Math.PI / 4;
      for (const s of sides) m.box(slate, 0, y + 0.71, s * w * 0.397, w * 1.236, 0.114, 0.143);
    }
  } else if (id === 'orthodox') {
    m.box(ivory, 0, 0.927, 0, 3.16, 1.526, 1.681);
    for (const x of [-1.135, 0, 1.135]) {
      const h = x === 0 ? 2.869 : 1.909;
      m.post(ivory, x, h * 0.511, 0, 1.19, h);
      m.oval(0x388777, x, h, 0, 1.393, 0.988, 1.393);
      m.part(spire, 0x388777, x, h + 0.432, 0, 0.693, 0.618, 0.693);
      m.post(0xdaa53a, x, h + 0.914, 0, 0.068, 0.551);
      m.box(0xe0aa49, x, h + 0.975, 0, 0.331, 0.061, 0.062);
      for (const s of sides) m.box(glass, x, 1.127, s * 0.855, 0.278, 0.727, 0.086);
    }
  } else if (id === 'ainukotan' || id === 'abashiri-prison') {
    const wood = id === 'ainukotan';
    for (const s of sides) {
      m.box(wood ? timber : 0xa94432, s * 1.172, 1.071, 0, wood ? 0.397 : 1.107, 1.863, 0.965);
      m.box(wood ? 0xd5a05d : ivory, s * 1.172, 1.724, 0, wood ? 0.559 : 1.237, 0.201, 1.122);
      m.box(wood ? timber : slate, s * 1.172, 0.314, -0.047, wood ? 0.528 : 1.203, 0.232, 1.193);
      if (wood)
        for (let i = 0; i < 3; i++)
          m.box(0xffce89, s * 1.17, 0.682 + i * 0.36, 0.497, 0.201, 0.201, 0.076).rotation.z = Math.PI / 4;
      else m.box(glass, s * 1.172, 1.109, 0.495, 0.402, 0.731, 0.078);
      m.beam(wood ? timber : slate, [0, 2.893, 0], [s * 1.888, 2.019, 0], 0.203, 1.264);
    }
    m.box(wood ? 0x9d6336 : 0xb85636, 0, 1.968, 0, 2.737, 0.419, 1.044);
    if (wood) m.oval(0x84603e, 0, 2.476, 0.038, 0.859, 0.902, 0.722);
    else for (let i = -4; i <= 4; i++) m.post(slate, i * 0.139, 1, 0, 0.054, 1.75);
  } else {
    const zoo = id === 'asahiyama',
      museum = id === 'tento',
      h = museum ? 1.811 : 1.204;
    m.box(zoo ? 0xc5e2e2 : timber, 0, h / 2 + 0.203, 0, 3.539, h, 1.629);
    for (let i = -5; i <= 5; i++)
      for (const s of sides)
        m.box(i % 3 === 0 ? 0x4496ad : glass, i * 0.311, h * 0.51 + 0.233, s * 0.826, 0.271, h * 0.795, 0.08);
    m.box(museum ? silver : slate, 0, h + 0.238, 0, 3.877, 0.194, 1.943);
    if (museum) {
      m.post(0x4195ab, 0, h + 0.61, 0, 1.303, 0.602);
      m.post(ivory, 0, h + 0.972, 0, 1.62, 0.128);
    }
    if (zoo)
      for (const x of [-0.69, 0, 0.69]) {
        m.oval(0x203649, x, 0.669, 0.937, 0.37, 0.738, 0.361);
        m.oval(ivory, x, 0.574, 1.029, 0.301, 0.496, 0.238);
        m.box(0xf4a535, x, 0.821, 1.141, 0.145, 0.081, 0.171);
      }
  }
  return m;
}

function crossing(id: string) {
  const m = new Model(),
    dome = id === 'wakkanaidome',
    arches = id === 'taushubetsu';
  m.box(water, 0, 0.083, 0.025, 5.241, 0.164, 1.997);
  if (dome) {
    m.box(0xbcbab5, 0, 0.23, 0, 5.163, 0.228, 1.84);
    for (let j = 0; j < 8; j++) {
      const a = ((j + 0.5) * Math.PI) / 16;
      m.box(
        0xd1d0cb,
        0,
        0.394 + 1.526 * Math.cos(a),
        0.793 - 1.565 * Math.sin(a),
        5.17,
        0.15,
        0.346,
      ).rotation.x = -a;
    }
    for (let i = -6; i <= 6; i++) m.post(ivory, i * 0.4, 1.111, 0.718, 0.15, 1.533);
  } else {
    const color = arches ? 0x998674 : 0x7e8580;
    m.box(color, 0, 1.254, 0, 5.19, 0.238, 1.06);
    for (const s of sides) m.box(0xaaa497, 0, 1.387, s * 0.504, 5.222, 0.079, 0.112);
    for (let i = -2; i <= 2; i++) m.box(color, i * 1.238, 0.693, 0, 0.241, 1.088, 0.922);
    for (let i = -2; i < 2; i++) {
      if (arches)
        for (let j = 0; j <= 8; j++) {
          const a = (j * Math.PI) / 8;
          m.box(
            color,
            (i + 0.5) * 1.238 + Math.cos(a) * 0.58,
            0.623 + Math.sin(a) * 0.516,
            0,
            0.206,
            0.298,
            0.951,
          ).rotation.z = a;
        }
      else for (const s of sides) m.post(slate, (i + 0.5) * 1.23, 1.593, s * 0.481, 0.094, 0.441);
    }
    if (!arches) for (const s of sides) m.box(0x457467, 0, 1.793, s * 0.481, 5.177, 0.066, 0.096);
  }
  if (!dome) return m.bridgeEnds(2.59, 1.373, 0.95);
  return m;
}

function ship(historic: boolean) {
  const m = new Model();
  m.deck(
    historic ? timber : red,
    [
      [-2.181, -0.322],
      [-1.837, -0.76],
      [1.246, -0.76],
      [2.375, 0],
      [1.246, 0.76],
      [-1.837, 0.76],
      [-2.181, 0.322],
    ],
    0.09,
    0.689,
  );
  m.box(0xdbbd82, -0.228, 0.812, 0, 3.569, 0.098, 1.356);
  if (historic) {
    for (const x of [-1.294, -0.092, 1.083]) {
      m.post(timber, x, 1.936, 0, 0.076, 2.229);
      for (let j = 0; j < 2; j++) {
        const w = 1.317 - j * 0.418;
        m.box(timber, x, 2.736 - j * 0.695, 0, 0.06, 0.069, w);
        m.box(ivory, x, 2.423 - j * 0.695, 0, 0.081, 0.528, w * 0.889).rotation.y = 0.39;
      }
      for (const s of sides) m.beam(slate, [x, 2.417, 0], [x - 0.384, 0.86, s * 0.643], 0.025);
    }
  } else {
    m.box(ivory, -0.323, 1.2, 0, 2.443, 0.799, 1.217);
    m.box(red, -0.232, 1.634, 0, 2.813, 0.149, 1.393);
    m.post(slate, -0.326, 1.996, 0, 0.078, 0.609);
    for (const s of sides) {
      for (let i = -3; i <= 3; i++) m.box(glass, -0.277 + i * 0.298, 1.326, s * 0.62, 0.239, 0.299, 0.072);
      for (let j = 0; j < 7; j++)
        m.post(j % 2 ? red : ivory, 1.479 + j * 0.187, 0.404, s * 0.613, 0.474, 0.198).rotation.z =
          Math.PI / 2;
    }
  }
  return m;
}

function train(id: string) {
  const m = new Model(),
    steam = id === 'amemiya';
  for (let i = -6; i <= 6; i++) m.box(timber, i * 0.353, 0.061, 0, 0.151, 0.12, 1.557);
  for (const s of sides) {
    m.box(slate, 0, 0.169, s * 0.509, 4.669, 0.103, 0.092);
    for (const x of [-1.583, -0.987, 0.987, 1.583])
      m.post(0x252733, x, 0.469, s * 0.516, 0.528, 0.169).rotation.x = Math.PI / 2;
  }
  m.box(steam ? slate : 0x963528, 0, 0.718, 0, 4.162, 0.194, 1.191);
  if (steam) {
    m.post(slate, 0.664, 1.228, 0, 0.929, 2.679).rotation.z = Math.PI / 2;
    m.post(slate, 1.533, 1.873, 0, 0.301, 0.819);
    m.post(0x363638, 1.533, 2.241, 0, 0.469, 0.143);
    m.box(0x305142, -1.317, 1.303, 0, 1.312, 1.18, 1.204);
    m.box(slate, -1.317, 1.977, 0, 1.613, 0.152, 1.447);
    for (const s of sides) m.box(glass, -1.292, 1.507, s * 0.61, 0.765, 0.546, 0.05);
  } else {
    m.box(id === 'kofuku-car' ? 0xc44636 : ivory, 0, 1.267, 0, 4.069, 1.036, 1.24);
    m.oval(silver, 0, 1.837, 0, 4.453, 0.312, 1.476);
    for (const s of sides) {
      m.box(id === 'kofuku-car' ? ivory : 0x395aa8, 0, 1.092, s * 0.625, 4.043, 0.117, 0.056);
      for (let j = -4; j <= 4; j++) m.box(glass, j * 0.416, 1.474, s * 0.632, 0.331, 0.37, 0.037);
    }
  }
  return m;
}

export function hokkaidoModel(id: string): Model | undefined {
  if (!id.startsWith('hokkaido-')) return;
  const key = id.slice('hokkaido-'.length);
  switch (key) {
    case 'sapporo-clock':
      return clockHouse();
    case 'red-brick':
    case 'hakodate-hall':
      return civic(key === 'hakodate-hall');
    case 'tv-tower':
    case 'goryokaku-tower':
      return tower(key === 'tv-tower');
    case 'otaru-canal':
    case 'otaru-kura':
    case 'kofuku':
    case 'kunimare':
    case 'kanemori':
      return storehouse(key);
    case 'goryokaku':
      return fortress();
    case 'cape-chikyu':
    case 'notoro-light':
    case 'nosappu':
    case 'soya':
      return beacon(key);
    case 'matsumae-castle':
    case 'asahiyama':
    case 'orthodox':
    case 'naitai-terrace':
    case 'tento':
    case 'abashiri-prison':
    case 'ainukotan':
      return civicSite(key);
    case 'taushubetsu':
    case 'nusamai':
    case 'wakkanaidome':
      return crossing(key);
    case 'esashi-kaiyo':
    case 'garinko':
      return ship(key === 'esashi-kaiyo');
    case 'kofuku-car':
    case 'rikubetsu-station':
    case 'amemiya':
      return train(key);
    default:
      return hokkaidoNature(key);
  }
}
