import { Model, colors as p, cone, flower, eyes, sides, turn, seedOf, ring } from '../collection/miniature';

const sea = p.azure;
const fur = p.tan;

function animal(m: Model, id: string) {
  if (id === 'izumi-tsuru' || id === 'sado-toki') {
    m.oval(p.paper, 0, 0.68, 0, 0.89, 0.549, 0.636);
    for (const s of sides) {
      m.post(p.ink, s * 0.119, 0.307, 0, 0.045, 0.614);
      m.oval(id === 'sado-toki' ? p.blush : p.slate, 0.248, 0.708, s * 0.19, 0.846, 0.298, 0.252).rotation.z =
        0.264;
    }
    m.beam(p.paper, [-0.23, 0.771, 0], [-0.408, 1.263, 0], 0.139);
    m.oval(p.white, -0.424, 1.313, 0, 0.382, 0.346, 0.311);
    m.oval(p.red, -0.48, 1.428, 0, 0.227, 0.111, 0.217);
    m.oval(p.ink, -0.48, 1.346, 0.145, 0.069, 0.069, 0.04);
    m.part(cone, p.ochre, -0.766, 1.243, 0, 0.161, 0.482, 0.108).rotation.z = 1.8;
    return;
  }
  if (id === 'amakusa-iruka' || id === 'hiwasa-umigame' || id === 'mutsugoro') {
    const turtle = id === 'hiwasa-umigame',
      fish = id === 'mutsugoro';
    const c = turtle ? p.green : fish ? p.slate : p.azure;
    m.oval(c, 0, 0.47, 0, 1.61, turtle ? 0.81 : 0.636, turtle ? 1.22 : 0.728);
    m.oval(turtle ? p.leaf : c, -0.73, 0.56, 0, 0.618, 0.459, 0.494);
    for (const s of sides) {
      m.oval(p.ink, -0.844, fish ? 0.782 : 0.595, s * 0.216, 0.091, 0.116, 0.075);
      m.oval(c, turtle ? -0.31 : 0.14, 0.388, s * 0.415, 0.319, 0.127, 0.711).rotation.y = -0.54 * s;
      m.oval(c, turtle ? 0.544 : 0.829, 0.352, s * 0.237, 0.342, 0.114, 0.553).rotation.y = -0.65 * s;
    }
    if (turtle) for (let i = -1; i <= 1; i++) m.oval(p.leaf, i * 0.299, 0.789, 0, 0.308, 0.169, 0.542);
    else m.part(cone, c, 0.122, 0.839, 0, 0.231, 0.426, 0.162).rotation.z = -0.417;
    return;
  }
  const deer = id === 'nara-shika',
    dog = id === 'akita-inu',
    dinosaur = id === 'katsuyama-kyoryu',
    monkey = id === 'onsen-zaru';
  const c = dog ? p.sand : dinosaur ? p.teal : deer ? p.tan : p.brown;
  m.oval(c, 0.108, 0.591, 0, 1.197, 0.611, 0.652);
  const y = dinosaur ? 1.517 : 1.089;
  m.beam(c, [-0.248, 0.653, 0], [-0.527, y, 0], 0.319);
  m.oval(c, -0.539, y, 0, 0.763, 0.668, 0.658);
  m.oval(monkey ? p.blush : p.beige, -0.644, y - 0.067, 0.184, 0.523, 0.381, 0.411);
  eyes(m, -0.629, y + 0.051, 0.369, 0.147);
  m.oval(p.ink, -0.662, y - 0.041, 0.393, 0.119, 0.082, 0.051);
  for (const s of sides) {
    if (deer)
      for (const sign of sides)
        m.beam(p.bark, [-0.522 + s * 0.146, 1.287, 0], [-0.544 + s * 0.241 + 0.114 * sign, 1.784, 0], 0.059);
    if (!dinosaur)
      m.part(cone, c, -0.526 + s * 0.242, y + 0.321, 0, 0.209, 0.341, 0.239).rotation.z = -0.296 * s;
    for (const z of sides) m.post(c, s * 0.361 + 0.073, 0.298, 0.171 * z, 0.151, 0.599);
  }
  if (dog) ring(m, p.beige, 0.718, 0.804, 0, 0.36);
  if (dinosaur) m.part(cone, p.green, 1.009, 0.566, 0, 0.394, 0.921, 0.327).rotation.z = -1.63;
  if (monkey) m.post(p.aqua, 0, 0.178, 0, 1.689, 0.732);
}

function figure(m: Model, id: string) {
  const ninja = id === 'iga-ninja',
    mask = id === 'namahage' || id === 'iwami-kagura';
  const robe = ninja
    ? p.night
    : id === 'yosakoi'
      ? p.gold
      : id === 'gujo-odori'
        ? p.azure
        : id === 'awa-odori'
          ? p.blush
          : p.red;
  m.part(cone, robe, 0, 0.544, 0, 1.041, 1.497, 0.749);
  m.post(p.gold, 0, 0.478, 0, 0.583, 0.139);
  m.oval(ninja ? p.night : p.ink, 0, 1.184, -0.064, 0.899, 0.846, 0.859);
  m.oval(mask ? p.vermilion : p.beige, 0, 1.133, 0.178, 0.777, ninja ? 0.215 : 0.636, 0.521);
  eyes(m, 0, 1.159, 0.418, 0.147);
  for (const s of sides) {
    m.beam(robe, [0, 0.681, 0], [s * 0.643, ninja ? 0.395 : 1.144, 0.057], 0.249);
    if (mask) m.part(cone, p.paper, 0.244 * s, 1.629, 0.121, 0.131, 0.518, 0.157).rotation.z = -s * 0.364;
    if (id === 'yamaga-toro') m.post(p.gold, s * 0.229, 1.705, 0, 0.234, 0.354);
    if (id === 'awaji-ningyo') m.post(p.bark, s * 0.638, 0.599, 0.087, 0.048, 1.16);
    if (id === 'yosakoi') m.box(p.red, s * 0.657, 1.367, 0.096, 0.239, 0.418, 0.073);
  }
  if (id === 'awa-odori') m.part(cone, p.sand, 0, 1.567, 0, 1.184, 0.442, 0.808).rotation.z = -0.363;
  if (id === 'eisa') m.post(p.cream, 0.168, 0.61, 0.395, 0.526, 0.38).rotation.x = 1.569;
  if (ninja) m.beam(p.silver, [-0.559, 0.347, 0.091], [-1.256, 1.147, 0.121], 0.08);
}

export function diorama(id: string) {
  const m = new Model(),
    seed = seedOf(id);
  switch (id) {
    case 'sado-toki':
    case 'izumi-tsuru':
    case 'amakusa-iruka':
    case 'hiwasa-umigame':
    case 'mutsugoro':
    case 'katsuyama-kyoryu':
    case 'akita-inu':
    case 'toimisaki':
    case 'onsen-zaru':
    case 'nara-shika':
      animal(m, id);
      break;
    case 'iga-ninja':
    case 'namahage':
    case 'iwami-kagura':
    case 'gujo-odori':
    case 'yosakoi':
    case 'awa-odori':
    case 'yamaga-toro':
    case 'awaji-ningyo':
    case 'eisa':
      figure(m, id);
      break;
    case 'denshogiku':
    case 'echizen-suisen':
    case 'oshima-tsubaki':
      for (let i = -2; i <= 2; i++) {
        const h = 1 - Math.abs(i) * 0.153,
          x = i * 0.449;
        m.post(p.forest, x, h / 2, 0, 0.068, h);
        flower(
          m,
          id === 'denshogiku' ? p.yellow : id === 'echizen-suisen' ? p.white : p.red,
          x,
          h,
          0.13,
          0.38,
          id === 'denshogiku' ? 12 : 6,
        );
        m.oval(p.green, x + 0.14, h * 0.38, 0, 0.43, 0.149, 0.16).rotation.z = 0.563;
      }
      break;
    case 'oyama-senmaida':
      for (let i = 0; i < 6; i++) {
        m.oval(p.ochre, 0, 0.129 + i * 0.17, -i * 0.273, 2.325 - 0.137 * i, 0.26, 0.911);
        m.oval(p.lime, 0, 0.203 + i * 0.17, -i * 0.273, 2.316 - 0.137 * i, 0.191, 0.873);
      }
      break;
    case 'tsugaru-kaikyo':
    case 'kesennuma':
    case 'biwako':
    case 'ryuhyo':
      m.oval(sea, 0, 0.02, 0, 2.58, 0.179, 1.82);
      for (let i = 0; i < 7; i++)
        m.oval(
          p.ice,
          0.854 * Math.cos(i),
          0.113,
          0.584 * Math.sin(i),
          0.334,
          id === 'ryuhyo' ? 0.388 : 0.063,
          0.242,
        );
      if (id !== 'ryuhyo') {
        m.oval(p.red, 0, 0.256, 0, 1.642, 0.511, 0.688);
        m.box(p.paper, 0, 0.483, 0, 1.212, 0.289, 0.59);
        m.box(p.navy, 0, 0.578, 0.309, 1.067, 0.077, 0.046);
        if (id === 'biwako') m.part(cone, p.white, 0, 0.958, 0, 0.759, 0.986, 0.213);
        else m.post(id === 'kesennuma' ? p.ochre : p.ink, 0.342, 0.773, 0, 0.239, 0.464);
      }
      break;
    case 'asahidake':
    case 'kuju':
    case 'sanbesan':
    case 'mitakesan':
    case 'hachimantai':
    case 'nasu-kogen':
      for (let i = -1; i <= 1; i++) {
        const h = (i ? 0.82 : 1.26) + Math.sin(i + seed) * 0.16;
        m.part(cone, id === 'asahidake' ? p.slate : p.green, i * 0.734, h * 0.5, 0, 1.846, h, 1.546);
        m.part(
          cone,
          id === 'asahidake' || id === 'kuju' ? p.paper : p.leaf,
          i * 0.734,
          h * 0.809,
          0,
          0.741,
          h * 0.399,
          0.63,
        );
      }
      break;
    case 'ryusendo':
    case 'jodogahama':
    case 'kitayamazaki':
    case 'geibikei':
      m.oval(id === 'ryusendo' ? p.blue : p.aqua, 0, 0.025, 0, 2.441, 0.163, 1.527);
      for (const s of sides)
        for (let i = 0; i < 4; i++) {
          const h = 1 + 0.459 * Math.sin(i + seed);
          m.oval(
            id === 'jodogahama' ? p.paper : p.slate,
            s * (0.679 + 0.241 * Math.sin(i)),
            h * 0.386,
            0.462 - i * 0.287,
            0.584,
            h,
            0.57,
          );
          if (id === 'ryusendo')
            m.part(cone, p.silver, 0.21 * s, 1.024, -i * 0.241, 0.248, 0.628, 0.248).rotation.x = Math.PI;
        }
      if (id === 'geibikei') m.oval(p.sand, 0, 0.182, 0.293, 0.376, 0.22, 0.937);
      break;
    case 'odaigahara':
    case 'yanbaru':
    case 'kawazuzakura':
      for (let i = -2; i <= 2; i++) {
        const h = 0.749 + 0.335 * Math.sin(i + seed);
        m.post(fur, i * 0.429, h * 0.46, -Math.sin(i), 0.147, h);
        m.oval(
          id === 'kawazuzakura' ? p.blush : i % 2 ? p.green : p.leaf,
          i * 0.429,
          h,
          -Math.sin(i),
          0.846,
          0.846,
          0.847,
        );
      }
      break;
    case 'nagaoka-hanabi':
    case 'hamamatsu-tako':
    case 'sendai-tanabata':
      for (let i = -1; i <= 1; i++) {
        const y = i ? 0.971 : 1.539;
        m.post(p.green, i * 0.919, y * 0.5, 0, 0.03, y);
        for (let j = 0; j < 11; j++) {
          const t = (turn * j) / 11,
            c = [p.red, p.gold, p.azure, p.blush][j % 4]!;
          if (id === 'nagaoka-hanabi')
            m.oval(
              c,
              i * 0.919 + 0.441 * Math.sin(t),
              y + 0.441 * Math.cos(t),
              0,
              0.095,
              0.348,
              0.095,
            ).rotation.z = -t;
          else if (id === 'hamamatsu-tako')
            m.box(c, i * 0.919 + (j - 5) * 0.049, y, 0.023, 0.051, 0.615, 0.084);
          else m.box(c, i * 0.919 + 0.214 * Math.sin(t), y - 0.316, 0.214 * Math.cos(t), 0.077, 0.696, 0.078);
        }
      }
      break;
    case 'kishiwada-danjiri':
    case 'karatsu-kunchi':
    case 'chichibu-yomatsuri':
    case 'nagahama-hikiyama':
    case 'kiriko-matsuri':
      m.box(fur, 0, 0.411, 0, 1.644, 0.389, 1.388);
      for (const s of sides) {
        for (const j of sides) m.post(p.bark, s * 0.484, 0.211, j * 0.657, 0.419, 0.184).rotation.x = 1.57;
        m.post(p.red, s * 0.526, 1.042, 0, 0.102, 1.113);
      }
      if (id === 'karatsu-kunchi') {
        m.oval(p.red, 0, 1.126, 0, 1.563, 1.208, 1.032);
        eyes(m, 0, 1.204, 0.498, 0.263);
      } else {
        m.box(id === 'kiriko-matsuri' ? p.white : p.navy, 0, 1.469, 0, 1.798, 0.251, 1.357);
        for (let i = -2; i <= 2; i++)
          m.oval(
            id === 'chichibu-yomatsuri' ? p.gold : p.vermilion,
            0.294 * i,
            1.092,
            0.469,
            0.257,
            0.436,
            0.25,
          );
      }
      break;
    case 'yuki-matsuri':
    case 'toro-iseki':
    case 'upopoy':
    case 'kinugawa-onsen':
    case 'kaike-onsen': {
      const snow = id === 'yuki-matsuri',
        spa = id.endsWith('onsen');
      m.box(snow ? p.ice : fur, 0, 0.394, 0, 1.453, 0.793, 1.027);
      for (const s of sides)
        m.box(snow ? p.white : spa ? p.navy : p.sand, s * 0.421, 0.998, 0, 1.162, 0.179, 1.263).rotation.z =
          -s * 0.572;
      m.box(p.bark, 0, 0.309, 0.521, 0.347, 0.62, 0.05);
      if (spa) {
        m.oval(p.aqua, 0, 0.024, 0.919, 1.531, 0.163, 0.817);
        for (const s of sides) m.oval(p.paper, s * 0.418, 0.538, 0.935, 0.167, 0.631, 0.189);
      } else if (snow) for (const s of sides) m.post(p.white, 0.904 * s, 0.634, 0, 0.542, 1.28);
      else if (id === 'toro-iseki') for (const s of sides) m.post(fur, s * 0.821, 0.113, 0.52, 0.136, 0.886);
      else
        for (const s of sides) m.box(p.ice, s * 0.426, 0.464, 0.534, 0.214, 0.212, 0.079).rotation.z = 0.786;
      break;
    }
    default:
      return;
  }
  return m;
}
