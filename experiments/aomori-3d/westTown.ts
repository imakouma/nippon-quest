import { CylinderGeometry, TorusGeometry } from 'three';
import { Model, glass, ivory, sides, slate } from './model';
import { roof as hipRoof } from './keijiTemples';

// Outdoor town facades. The displays follow the merchants and artisans in each town's NPC data.
const shops = {
  tottori: { plaster: 0xffefc9, tile: 0xae5037, cloth: 0x53854b, rise: 0.81, width: 3.52 },
  shimane: { plaster: 0xf6deb9, tile: 0x95412f, cloth: 0x374565, rise: 0.93, width: 3.44 },
  okayama: { plaster: ivory, tile: slate, cloth: 0xa55061, rise: 0.73, width: 3.71 },
  hiroshima: { plaster: 0xc27d49, tile: 0x3c4c57, cloth: 0xb83522, rise: 0.55, width: 3.61 },
  yamaguchi: { plaster: 0xfff4dc, tile: 0x485863, cloth: 0x2d7b87, rise: 0.71, width: 3.37 },
  tokushima: { plaster: 0xf8e4bc, tile: 0x414955, cloth: 0x213c7b, rise: 0.79, width: 3.7 },
  kagawa: { plaster: 0xf5d6a1, tile: 0x3b4544, cloth: 0x2f466a, rise: 0.61, width: 3.56 },
  ehime: { plaster: 0xf5dbc4, tile: 0x514637, cloth: 0xd86d19, rise: 0.77, width: 3.66 },
  kochi: { plaster: 0xd5ac77, tile: 0x42465d, cloth: 0x397756, rise: 0.65, width: 3.79 },
  fukuoka: { plaster: 0xdba166, tile: 0x444657, cloth: 0xa32e25, rise: 0.58, width: 3.69 },
  saga: { plaster: ivory, tile: 0x416889, cloth: 0x224f8e, rise: 0.88, width: 3.55 },
  nagasaki: { plaster: 0x83b39b, tile: 0x963d29, cloth: 0xc98a29, rise: 0.84, width: 3.77 },
  kumamoto: { plaster: ivory, tile: 0x263745, cloth: 0xa32c27, rise: 0.76, width: 3.45 },
  oita: { plaster: 0xd7aa79, tile: 0x37494b, cloth: 0x2e794a, rise: 0.91, width: 3.33 },
  miyazaki: { plaster: 0xeac386, tile: 0x624333, cloth: 0x9f4826, rise: 0.69, width: 3.46 },
  kagoshima: { plaster: 0xf7e6cd, tile: 0x48515a, cloth: 0x743660, rise: 0.66, width: 3.62 },
  okinawa: { plaster: 0xf3d897, tile: 0xc14a29, cloth: 0x268e96, rise: 0.86, width: 3.83 },
};
type Town = keyof typeof shops;
export const isWestTown = (id: string): id is Town => Object.hasOwn(shops, id);
const wood = 0x713b24,
  dark = 0x44281d,
  gold = 0xffce68;
const rim = new TorusGeometry(0.5, 0.063, 6, 16);
const bow = new TorusGeometry(0.5, 0.03, 6, 16, Math.PI).rotateZ(Math.PI / 2);
const bowl = new CylinderGeometry(0.5, 0.25, 0.53, 16);
const gable = new CylinderGeometry(0, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4);

function roofline(m: Model, id: Town, h: number) {
  const { tile, rise, width, plaster } = shops[id];
  const w = width + 0.501;
  if (id === 'okinawa' || id === 'kumamoto' || id === 'ehime' || id === 'oita') {
    hipRoof(m, 0, h, 0, w, 2.794, rise, tile);
    if (id === 'ehime' || id === 'oita') {
      m.box(plaster, 0, h + rise, 0, 1.033, 0.667, 0.886);
      for (const s of sides)
        for (let i = -2; i <= 2; i++) m.box(dark, i * 0.181, h + rise, s * 0.454, 0.083, 0.388, 0.04);
      hipRoof(m, 0, h + rise + 0.299, 0, 1.46, 1.289, 0.39, tile);
      if (id === 'oita')
        for (let i = 0; i < 4; i++)
          m.oval(0xe3dfcf, 0.122 * i, h + rise + 0.869 + i * 0.169, 0, 0.271 + i * 0.045, 0.253, 0.292);
    }
    if (id === 'kumamoto')
      for (const s of sides) m.beam(gold, [s, h + rise, 0], [s * 1.186, h + rise + 0.318, 0], 0.125);
    return;
  }
  const slope = Math.hypot(1.328, rise),
    pitch = Math.atan2(rise, 1.328);
  for (const s of sides) {
    m.box(tile, 0, h + rise / 2, s * 0.664, w, 0.136, slope + 0.115).rotation.x = s * pitch;
    for (let i = -10; i <= 10; i++)
      m.box(
        id === 'nagasaki' ? 0x802e22 : 0x313645,
        (i * w) / 21,
        h + rise / 2 + 0.079,
        s * 0.664,
        0.036,
        0.034,
        slope + 0.114,
      ).rotation.x = s * pitch;
    for (let i = 0; i < 10; i++)
      m.box(
        plaster,
        s * (width / 2 - 0.086),
        h + (rise * (i + 0.5)) / 10,
        0,
        0.169,
        rise / 10,
        Math.min(2.136, 2.63 * (1 - i / 10)),
      );
    for (const t of sides)
      m.beam(wood, [(s * width) / 2, h + 0.034, t * 1.312], [(s * width) / 2, h + rise, 0], 0.107);
  }
  m.box(tile, 0, h + rise + 0.073, 0, w + 0.067, 0.158, 0.214);
  if (id === 'tokushima' || id === 'okayama') {
    // Capped party walls keep the silhouette of the udatsu and white storehouses.
    const parapet = id === 'tokushima' ? 0.33 : 0;
    for (const s of sides) {
      m.box(ivory, (s * width) / 2, h - 0.056 + parapet / 2, 0.352, 0.197, 1.529 + parapet, 2.505);
      m.part(gable, tile, (s * width) / 2, h + 0.792 + parapet, 0.352, 0.433, 0.383, 2.911);
    }
  }
  if (id === 'nagasaki') {
    m.box(0x9b4731, -1.246, h + 0.547, -0.403, 0.394, 1.419, 0.443);
    m.box(ivory, -1.246, h + 1.27, -0.403, 0.472, 0.142, 0.535);
  }
}

function fruit(m: Model, kind: 'pear' | 'peach' | 'orange' | 'yuzu' | 'kabosu' | 'indigo') {
  const tint = {
    pear: 0xd4d94c,
    peach: 0xff9c95,
    orange: 0xff8318,
    yuzu: 0xffdf23,
    kabosu: 0x74b932,
    indigo: 0x69a833,
  }[kind];
  for (const s of sides) {
    const x = 1.231 * s;
    m.box(wood, x, 0.308, 1.511, 0.797, 0.384, 0.563);
    for (let i = 0; i < 3; i++) m.box(0xb57b3f, x, 0.184 + i * 0.134, 1.806, 0.79, 0.098, 0.025);
    for (let i = -1; i <= 1; i++) m.oval(tint, x + i * 0.23, 0.529, 1.568, 0.24, 0.231, 0.221);
    m.oval(tint, x, 0.704, 1.498, 0.26, 0.256, 0.241).name = kind;
    m.oval(0x2d7139, x + 0.078, 0.835, 1.503, 0.211, 0.093, 0.144).rotation.z = 0.512;
  }
  if (kind === 'pear' || kind === 'peach') {
    for (const s of sides) {
      m.oval(tint, s * 0.143, 1.926, 1.461, 0.574, 0.693, 0.48);
      m.oval(0x579044, s * 0.268, 2.254, 1.425, 0.537, 0.165, 0.162).rotation.z = s * 0.391;
    }
    m.box(wood, 0, 2.269, 1.449, 0.087, 0.285, 0.092);
  }
}

function display(m: Model, id: Town) {
  switch (id) {
    case 'tottori':
      return fruit(m, 'pear');
    case 'okayama':
      return fruit(m, 'peach');
    case 'kochi':
      return fruit(m, 'yuzu');
    case 'ehime':
      return fruit(m, 'orange');
    case 'oita':
      return fruit(m, 'kabosu');
    case 'tokushima':
      fruit(m, 'indigo');
      for (let i = -2; i <= 2; i++)
        m.box(i % 2 ? 0x2e5683 : 0x263766, i * 0.509, 1.927, 1.25, 0.449, 0.59, 0.035);
      break;
    case 'shimane':
    case 'saga':
      for (const s of sides) {
        m.box(wood, s * 1.223, 0.34, 1.48, 0.868, 0.51, 0.628);
        m.part(bowl, ivory, s * 1.226, 0.727, 1.502, 0.623, 0.567, 0.623);
        if (id === 'shimane') {
          for (let i = -1; i <= 1; i++)
            m.oval(0x423d4d, 1.221 * s + i * 0.176, 0.912, 1.529, 0.207, 0.244, 0.137).name = 'clam';
        } else {
          m.post(0x275699, s * 1.226, 0.862, 1.503, 0.629, 0.069).name = 'porcelain';
          for (let i = -2; i <= 2; i++)
            m.box(0x1c3a34, 1.223 * s + 0.094 * i, 1.005, 1.475, 0.083, 0.44, 0.083).rotation.z = -0.131 * i;
        }
      }
      break;
    case 'hiroshima':
    case 'fukuoka':
      m.box(0xaa5c31, 1.252, 0.538, 1.617, 1.126, 0.527, 0.61);
      m.box(slate, 1.252, 0.834, 1.617, 1.188, 0.112, 0.653);
      if (id === 'hiroshima') {
        m.post(0xd59844, 1.239, 0.936, 1.654, 0.494, 0.121).name = 'griddle';
        for (let k = -1; k <= 1; k++)
          m.box(ivory, 1.24 + k * 0.118, 1.005, 1.65, 0.043, 0.024, 0.376).rotation.y = 0.39;
      } else {
        for (const s of sides)
          m.part(rim, dark, 1.25 + s * 0.336, 0.226, 1.941, 0.393, 0.393, 0.393).name = 'cart';
        for (const x of [0.945, 1.511]) m.part(bowl, ivory, x, 1.001, 1.63, 0.405, 0.449, 0.405);
      }
      m.oval(0xd93f25, -1.13, 0.969, 1.537, 0.616, 0.771, 0.559);
      for (const s of sides) m.post(dark, -1.13, 0.966 + 0.352 * s, 1.538, 0.337, 0.084);
      break;
    case 'kagawa':
      m.part(bowl, 0x285994, 0, 1.847, 1.453, 1.022, 0.844, 0.938).name = 'udon';
      m.oval(ivory, 0, 2.071, 1.454, 0.951, 0.126, 0.88);
      for (const s of sides) m.beam(wood, [0.117 * s, 2.039, 1.524], [0.715 + 0.092 * s, 2.694, 1.45], 0.062);
      break;
    case 'yamaguchi':
      m.oval(0x59899d, 0, 1.932, 1.501, 1.104, 0.804, 0.634).name = 'puffer';
      m.oval(ivory, 0.038, 1.807, 1.647, 0.932, 0.506, 0.401);
      m.oval(0x2c576a, -0.583, 1.949, 1.512, 0.317, 0.561, 0.175);
      m.oval(dark, 0.29, 2.02, 1.789, 0.133, 0.147, 0.09);
      break;
    case 'kumamoto':
      m.post(0xffcd45, 0, 1.943, 1.354, 0.925, 0.249).rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        m.oval(
          0xb26114,
          0.282 * Math.cos(angle),
          1.943 + 0.282 * Math.sin(angle),
          1.488,
          0.132,
          0.132,
          0.06,
        ).name = 'lotus';
      }
      break;
    case 'kagoshima':
    case 'nagasaki':
      for (const s of sides) {
        m.box(wood, s * 1.221, 0.359, 1.451, 0.881, 0.543, 0.601);
        const cake = id === 'nagasaki';
        for (let i = -1; i <= 1; i++) {
          const x = 1.205 * s + i * 0.231;
          m.box(cake ? 0xffd465 : ivory, x, 0.778, 1.48, 0.221, 0.283, 0.429).name = cake
            ? 'castella'
            : 'karukan';
          if (cake) m.box(0x8f411e, x, 0.921, 1.481, 0.224, 0.056, 0.432);
        }
      }
      break;
    case 'miyazaki':
      m.part(bow, 0xaf6c2e, -0.949, 1.011, 1.615, 1.248, 1.612, 0.782).name = 'bow';
      m.box(0xf1d886, -0.949, 1.011, 1.615, 0.03, 1.612, 0.028);
      for (const s of sides) m.box(dark, 1.255 + s * 0.268, 0.631, 1.526, 0.08, 1.262, 0.146);
      for (const y of [0.515, 0.881, 1.211]) m.box(0xc28348, 1.255, y, 1.617, 0.699, 0.167, 0.134);
      break;
    case 'okinawa':
      for (const s of sides) {
        const x = s * 1.564;
        m.box(0xbd9b73, x, 0.435, 1.528, 0.818, 0.874, 0.596);
        m.oval(0xa54126, x, 1.031, 1.536, 0.478, 0.419, 0.37).name = 'shisa';
        m.oval(0xd65c2f, x, 1.299, 1.601, 0.53, 0.466, 0.459);
        for (const t of sides) {
          m.oval(0xa44026, x + t * 0.184, 1.482, 1.534, 0.154, 0.214, 0.162);
          m.oval(dark, x + t * 0.108, 1.317, 1.812, 0.073, 0.103, 0.057);
        }
      }
  }
}

export function westTown(id: Town) {
  const m = new Model(),
    { width, plaster, tile, cloth } = shops[id];
  const port = id === 'nagasaki',
    island = id === 'okinawa',
    castle = id === 'kumamoto';
  const trim = port ? ivory : castle ? 0x252327 : dark;
  const h = island ? 1.78 : port ? 2.532 : 2.289;
  m.box(0x8b8177, 0, 0.098, 0, width + 0.243, 0.196, 2.421);
  m.box(plaster, 0, h / 2 + 0.075, 0, width, h - 0.124, 2.147);
  for (const y of [0.264, 1.331, h - 0.048]) m.box(trim, 0, y, 0, width + 0.137, 0.106, 2.235);
  const slats = port ? 1 : id === 'shimane' || id === 'tokushima' || id === 'kochi' ? 6 : 3;
  for (const s of sides) {
    for (const x of [-width * 0.485, -0.56, 0.56, width * 0.485])
      m.box(trim, x, h / 2, s * 1.094, 0.094, h, 0.093);
    for (const x of [-1.121, 0, 1.121]) {
      for (const y of island ? [0.835] : [0.835, 1.802]) {
        if (!x && y < 1 && s === 1) continue;
        m.box(trim, x, y, s * 1.117, 0.974, 0.702, 0.12);
        m.box(port || castle ? glass : 0xffd08a, x, y, s * 1.191, 0.848, 0.57, 0.051);
        for (let j = 1; j <= slats; j++)
          m.box(trim, x + 0.85 * (j / (slats + 1) - 0.5), y, s * 1.229, 0.041, 0.586, 0.043);
        m.box(trim, x, y + 0.046, s * 1.241, 0.866, 0.036, 0.047);
      }
    }
    for (const z of [-0.613, 0, 0.613]) {
      m.box(trim, (s * width) / 2, 0.872, z, 0.12, 0.812, 0.479);
      m.box(glass, s * (width / 2 + 0.073), 0.872, z, 0.037, 0.693, 0.37);
    }
    m.box(trim, s * 0.251, 0.794, 1.156, 0.494, 1.109, 0.187);
    m.box(glass, s * 0.251, 0.797, 1.262, 0.383, 0.881, 0.061);
  }
  m.box(0xc0ab91, 0, 0.094, 1.467, 1.181, 0.188, 0.666).name = 'threshold';
  const market = id === 'kochi' || id === 'fukuoka';
  if (!island) {
    m.box(market ? cloth : tile, 0, 1.405, 1.5, width + 0.286, 0.109, 0.869).rotation.x = 0.231;
    if (market)
      for (let j = -5; j <= 5; j++)
        m.box(ivory, j * 0.318, 1.47, 1.508, 0.144, 0.03, 0.852).rotation.x = 0.231;
  }
  if (port) {
    for (let j = -11; j <= 11; j++) m.box(ivory, j * 0.155, 1.718, 1.494, 0.059, 0.42, 0.065);
    m.box(ivory, 0, 1.955, 1.501, 3.701, 0.07, 0.078);
  } else {
    for (let i = -2; i <= 2; i++) m.box(cloth, 0.226 * i, 1.085, 1.451, 0.206, 0.44, 0.057);
    m.post(ivory, 0, 1.088, 1.491, 0.151, 0.034).rotation.x = Math.PI / 2;
  }
  roofline(m, id, h);
  display(m, id);
  m.scale.set(0.454, 0.492, 0.79 / 1.8);
  return m;
}
