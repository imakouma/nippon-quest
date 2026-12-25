import { ConeGeometry, DodecahedronGeometry } from 'three';
import { ivory, Model, sides, slate } from './model';
import { peaks } from './peaks';

const rock = new DodecahedronGeometry(0.5);
const fir = new ConeGeometry(0.5, 1, 7);
const water = 0x208bb8,
  grass = 0x7cb43a,
  bark = 0x88623d;

function pine(m: Model, x: number, y: number, z: number, h: number, bare = false) {
  m.post(bare ? 0xc4b8a1 : bark, x, y + h * 0.41, z, 0.093, h * 0.878);
  for (const s of sides) {
    if (bare)
      m.beam(
        0xcebeaa,
        [x, y + h * (s === 1 ? 0.4 : 0.61), z],
        [x + s * 0.186, y + h * (s === 1 ? 0.71 : 0.94), z - 0.07],
        0.05,
      );
    else
      m.part(
        fir,
        s === 1 ? 0x278357 : 0x175e44,
        x,
        y + h * (0.62 + s * 0.126),
        z,
        h * (0.628 - s * 0.108),
        h * 0.688,
        h * (0.628 - s * 0.108),
      );
  }
}

function flowers(id: string) {
  const m = new Model(),
    park = id === 'odori',
    lavender = id === 'tomita';
  m.box(0x7b633d, 0, 0.072, 0, 4.851, 0.149, 2.41);
  m.box(grass, 0, 0.149, 0, 4.918, 0.121, 2.481);
  const colors = lavender
    ? [0x6b459a, 0xaf68db, 0xffdd4b, 0x8a43bc, 0x7148bc]
    : [0xffdc41, 0xe8423a, ivory, 0xf88bab, 0xac62c9];
  for (let row = 0; row < 5; row++) {
    const z = (row - 2) * 0.446,
      y = 0.196 + (lavender ? (4 - row) * 0.094 : 0);
    m.box(0x589134, 0, y, z, 4.728, (y - 0.196) * 2 + 0.145, 0.378);
    for (let j = -7; j <= 7; j++) {
      if (park && Math.abs(j) < 2) continue;
      m.oval(
        colors[(row + (park ? Math.floor(Math.abs(j) / 3) : 0)) % 5]!,
        j * 0.305,
        y + 0.145 + 0.024 * Math.cos(j),
        z,
        0.351,
        0.202,
        0.33,
      );
    }
  }
  if (park) {
    m.box(0xdfc491, 0, 0.281, 0, 0.81, 0.067, 2.49);
    m.post(ivory, 0, 0.387, 0, 1.1, 0.236);
    m.post(0x3db8cd, 0, 0.512, 0, 0.906, 0.052);
    m.post(0xb6f5ff, 0, 0.762, 0, 0.106, 0.56);
    for (const s of sides) pine(m, 2.17 * s, 0.226, -0.95, 0.966);
  }
  return m;
}

function lake(id: string) {
  const m = new Model(),
    bare = id === 'blue-pond' || id === 'todowara',
    rim = id === 'mashu',
    islands = id === 'onuma' || id === 'toya',
    sand = id === 'kussharo' || id === 'saroma';
  const tint = bare
    ? 0x4dcadb
    : rim || id === 'shikotsu'
      ? 0x19679e
      : id === 'shikaribetsu'
        ? 0x21898f
        : water;
  m.oval(0x826e54, 0, 0.147, 0, 4.944, 0.44, 2.95);
  m.oval(tint, 0, 0.267, 0, 4.896, 0.302, 2.854);
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.489,
      z = -0.97 + 0.038 * i * i,
      h = (0.65 + 0.397 * Math.cos(i * 1.58)) * (id === 'akan' || id === 'shikotsu' ? 1.93 : 1);
    m.part(rock, rim ? 0x756f67 : 0x4c964c, x, 0.341, z, 0.928, h, 1.057);
    if (i % 2 === 0 && !bare) pine(m, x, 0.25 + h * 0.405, z, 0.848);
    if (bare) pine(m, x, 0.358, Math.sin(i * 2.39) * 0.49, 0.727 + Math.cos(i) * 0.282, true);
    if (rim || sand)
      m.part(rock, rim ? 0x878470 : 0xe6bf7c, x, rim ? 0.416 : 0.312, -z, 0.865, rim ? 0.533 : 0.26, 0.54);
    m.oval(0x8fe2e8, x, 0.393, 0.663 + 0.214 * Math.sin(i), 0.29, 0.022, 0.057);
  }
  if (islands || rim) {
    for (const j of id === 'onuma' ? [-1, 0, 1] : [0]) {
      const x = j * 1.234,
        z = 0.111 + 0.255 * Math.cos(j * 2.41);
      m.oval(grass, x, 0.391, z, rim ? 0.421 : 1.119, 0.465, 0.772);
      if (!rim) pine(m, x, 0.541, z, 0.72);
    }
  }
  return m;
}

function ridge(id: string) {
  const m = new Model(),
    white = id === 'noboribetsu',
    sulfur = id === 'iozan',
    cliff = id === 'sounkyo';
  m.oval(cliff ? water : 0xb89f7e, 0, 0.1, 0, 4.474, 0.287, 2.494);
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.269,
      h = cliff ? 1.81 + 0.533 * Math.cos(i * 1.882) : 0.544 + 0.683 * (1 + Math.cos(i * 0.68));
    m.part(
      rock,
      cliff ? 0x827f77 : white ? 0xded4bd : 0xb6a485,
      x,
      h * 0.53,
      -0.327 + 0.167 * Math.cos(i),
      cliff ? 0.487 : 1.116,
      h,
      1.265,
    );
    if (cliff) m.box(0x58595b, x, h * 0.436, 0.161, 0.176, h * 0.79, 0.311);
    else m.part(rock, sulfur ? 0xe4bf36 : 0xf5ead1, x, 0.224, 0.46 + 0.171 * Math.sin(i), 0.52, 0.394, 0.581);
  }
  return m;
}

function plains(id: string) {
  const m = new Model(),
    wet = id === 'kushiro-marsh' || id === 'tokachigawa',
    lakes = id === 'shiretoko-lakes';
  m.box(0x9c7852, 0, 0.091, 0, 4.477, 0.18, 2.57);
  m.box(wet ? 0xa5af56 : grass, 0, 0.174, 0, 4.493, 0.118, 2.587);
  for (let j = -5; j <= 5; j++) {
    const x = j * 0.394,
      z = 0.44 * Math.sin(j * 0.767);
    if (lakes) {
      if (j % 2 === 0) m.oval(water, x, 0.233, z, 0.818, 0.105, 0.883);
    } else if (wet || id === 'shiroimichi')
      m.beam(
        wet ? water : ivory,
        [x - 0.204, 0.245, z],
        [x + 0.204, 0.245, 0.44 * Math.sin((j + 1) * 0.767)],
        0.063,
        wet ? 0.632 : 0.242,
      );
    else
      for (const s of sides) {
        m.post(bark, x, 0.448, s * 0.779, 0.063, 0.543);
        if (j < 5) m.box(ivory, x + 0.197, 0.546, s * 0.779, 0.426, 0.065, 0.054);
      }
    if (j % 3 === 0) pine(m, x, 0.197, -1.008, j === 0 ? 1.201 : 0.868);
  }
  if (id === 'naitai')
    for (const x of [-1.088, 0.36]) {
      m.oval(ivory, x, 0.553, 0.04, 0.79, 0.414, 0.404);
      m.oval(slate, x + 0.344, 0.591, 0.156, 0.265, 0.303, 0.243);
      m.oval(slate, x - 0.149, 0.652, 0.135, 0.282, 0.234, 0.241);
      for (const s of sides) m.post(slate, x + s * 0.236, 0.337, 0.026, 0.102, 0.28);
    }
  if (id === 'tawadaira' || id === 'tokachi-racecourse') {
    m.box(ivory, 0, 0.563, -0.826, 1.936, 0.77, 0.646);
    m.box(slate, 0, 0.778, -0.486, 1.669, 0.223, 0.08);
    m.box(0x894438, 0, 0.991, -0.83, 2.13, 0.119, 0.893);
  }
  return m;
}

function shore(id: string) {
  const m = new Model(),
    arch = id === 'nabetsuru';
  m.oval(water, 0, 0.126, 0, 4.682, 0.391, 2.751);
  if (arch) {
    for (let i = 0; i <= 10; i++) {
      const a = (Math.PI * i) / 10;
      m.part(
        rock,
        i % 2 ? 0x796f66 : 0x918575,
        1.34 * Math.cos(a),
        0.264 + 1.692 * Math.sin(a),
        0,
        1.13,
        0.995,
        0.892,
      );
    }
    m.oval(grass, 0.286, 2.344, 0, 1.114, 0.267, 0.641);
    for (const s of sides) {
      m.part(rock, 0x615852, 1.468 * s, 0.37, -0.36, 0.847, 0.887, 0.71);
      m.oval(0xaee4e2, 1.378 * s, 0.275, 0.491, 1.121, 0.093, 0.251);
    }
  } else {
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.492,
        z = 0.72 * Math.cos(j * 0.646),
        h = 0.71 + 0.288 * Math.sin(j);
      m.part(rock, 0x847c66, x, 0.381, z - 0.503, 1.472, h, 1.476);
      m.oval(grass, x, 0.352 + h * 0.406, z - 0.554, 1.193, 0.29, 1.183);
    }
    if (id === 'hakodate-yama')
      for (let i = -3; i <= 3; i++)
        m.box(i % 2 ? ivory : 0xbfc2b9, i * 0.297, 0.883, 0.091, 0.202, 0.651 - 0.077 * Math.abs(i), 0.28);
    else pine(m, 0.317, 0.836, -0.35, 0.903);
  }
  return m;
}

export function hokkaidoNature(id: string) {
  switch (id) {
    case 'odori':
    case 'wakka':
    case 'tomita':
      return flowers(id);
    case 'onuma':
    case 'toya':
    case 'mashu':
    case 'shikotsu':
    case 'blue-pond':
    case 'todowara':
    case 'kussharo':
    case 'akan':
    case 'saroma':
    case 'nukabira':
    case 'shikaribetsu':
      return lake(id);
    case 'noboribetsu':
    case 'iozan':
    case 'sounkyo':
      return ridge(id);
    case 'naitai':
    case 'shiroimichi':
    case 'tawadaira':
    case 'kushiro-marsh':
    case 'shiretoko-lakes':
    case 'tokachi-racecourse':
    case 'tokachigawa':
      return plains(id);
    case 'rebun':
    case 'shiretoko-cape':
    case 'hakodate-yama':
    case 'nabetsuru':
      return shore(id);
    case 'rishiri':
      return peaks('aomori-iwaki');
    case 'oshinkoshin':
      return peaks('aomori-choshi-falls');
  }
}
