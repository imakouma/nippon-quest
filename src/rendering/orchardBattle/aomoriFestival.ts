import { model, type Model } from './geometry';
import { shape } from './heroShape';
import { blossom, body, boots, face, gold, ink, ivory, leaf, navy, sides, sprout } from './aomoriParts';

const red = '#ef4228',
  blue = '#174d99',
  scarlet = '#bd2a21',
  pink = '#ff86ae';

export function knight() {
  const m = model();
  boots(m, '#462631', 0.34, 1.05);
  const skin = body(m, '#e63839', [0, 0.878, 0], [0.722, 0.638, 0.615], 0.776);
  m.ell('#a92525', 0, 1.16, 0, 0.762, 0.093, 0.65, 0, 0, 0, 32);
  m.ell(red, 0, 1.259, 0, 0.732, 0.354, 0.632, 0, 0, 0, 30);
  m.ell('#ffa07a', -0.424, 1.456, 0.332, 0.102, 0.058, 0.044, 0, -0.392, 0.65);
  m.rod('#643526', [0, 1.536, 0], [-0.046, 1.772, 0], 0.071, 0.083);
  m.part(7);
  sprout(m, 0, 1.579, 0.011, 1.124);
  m.part(0);
  blossom(m, -0.189, 1.605, 0.193, 0.12);
  body(m, '#8f261c', [0, 0.489, 0], [0.671, 0.054, 0.579], 0.746);
  for (const h of [1.189, 0.502]) m.ell(gold, 0, h, h > 1 ? 0.656 : 0.55, 0.072, 0.06, 0.034);
  face(m, skin, 0.949, 0.268, 0.81);
  m.part(13);
  for (const s of sides) m.ell('#b92522', s * 0.677, 0.662, 0.153, 0.137, 0.182, 0.15);
  m.part(14);
  m.ell('#23732c', -0.673, 0.668, 0.459, 0.286, 0.394, 0.113);
  m.ell(leaf, -0.675, 0.675, 0.503, 0.238, 0.344, 0.114);
  m.rod('#96cd43', [-0.682, 0.37, 0.584], [-0.669, 0.979, 0.584], 0.023, 0.01);
  m.ell(red, -0.673, 0.663, 0.622, 0.08, 0.078, 0.033);
  m.rod('#8c5633', [0.793, 0.494, 0.137], [0.793, 0.937, 0.137], 0.043);
  m.rod(gold, [0.61, 0.877, 0.137], [0.965, 0.877, 0.137], 0.041);
  shape(m, leaf, [
    [0.793, 0.899, 0.137, 0.055, 0.046],
    [0.812, 1.215, 0.137, 0.116, 0.049],
    [0.854, 1.627, 0.137, 0.003, 0.006],
  ]);
  m.rod('#a1dc54', [0.794, 0.942, 0.188], [0.852, 1.548, 0.154], 0.023, 0.006);
  return m;
}

function lanterns(m: Model) {
  for (const s of sides) {
    const x = s * 0.616;
    m.ell(red, x, 1.074, -0.174, 0.475, 0.542, 0.231, 0, 0, s * 0.15, 24);
    m.ell(ivory, x, 1.074, -0.173, 0.406, 0.479, 0.258, 0, 0, s * 0.15, 24);
    for (const front of sides) {
      m.ell('#3a9ff1', s * 0.759, 1.064, -0.173 + 0.237 * front, 0.07, 0.351, 0.031, 0, 0, s * 0.108);
      m.ell('#ffe9b7', s * 0.848, 1.064, -0.173 + 0.209 * front, 0.058, 0.307, 0.032, 0, 0, s * 0.115);
    }
  }
}

function flames(m: Model) {
  for (const k of [-1, 0, 1]) {
    const x = k * 0.293,
      h = k === 0 ? 0.45 : 0.277;
    shape(
      m,
      '#fa6a19',
      [
        [x, 1.538, 0, 0.043],
        [x, 1.572 + h * 0.26, 0, 0.135],
        [x, 1.564 + h * 0.604, 0, 0.102],
        [x + k * 0.065, 1.562 + h, 0, 0.007],
      ],
      true,
    );
    m.ell('#ffdd51', x, 1.573 + h * 0.319, 0.073, 0.09, 0.131, 0.074);
    m.ell('#fff3af', x, 1.574 + h * 0.289, 0.124, 0.049, 0.079, 0.031);
  }
}

function fan(m: Model, large: boolean) {
  const n = large ? 12 : 9;
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n;
    for (const k of [0, 1]) {
      const r = (large ? 1.186 : 1.039) - k * 0.127;
      m.rod(
        k ? '#ffad18' : red,
        [Math.sin(a) * 0.314, 1 + Math.cos(a) * 0.148, -0.366 + k * 0.098],
        [Math.sin(a) * r, 1 + Math.cos(a) * r * 0.798, -0.379 + k * 0.098],
        0.284,
        0.007,
        7,
      );
    }
  }
  m.ell('#ef5c17', 0, 1, -0.37, 0.645, 0.64, 0.157);
}

export function festival(rank: 'child' | 'warrior' | 'general' | 'boss') {
  const m = model(),
    child = rank === 'child',
    warrior = rank === 'warrior',
    boss = rank === 'boss',
    general = boss || rank === 'general';
  if (general) fan(m, boss);
  else lanterns(m);
  boots(m, child ? scarlet : navy, child ? 0.332 : 0.428);
  body(m, child ? '#ff9241' : ivory, [0, 0.562, 0], [0.484, 0.346, 0.327], 0.584);
  body(m, red, [0, 0.356, 0], [0.553, 0.116, 0.388], 0.53);
  body(m, gold, [0, 0.467, 0], [0.525, 0.046, 0.374], 0.54);
  m.ell(red, 0, 0.558, 0.354, 0.108, 0.111, 0.031);
  if (warrior) m.ell('#ffad23', 0, 0.493, 0.355, 0.073, 0.075, 0.027);
  const skin = body(m, general ? ivory : red, [0, 1.111, 0], [0.55, 0.389, 0.433], 0.424);
  face(m, skin, 1.119, 0.248, 0.792, child ? 'smile' : 'stern');
  if (general && !boss) {
    for (const s of sides) m.ell(ink, s * 0.118, 0.933, 0.459, 0.152, 0.048, 0.029, 0, 0, s * 0.27);
    m.ell(ink, 0, 0.795, 0.403, 0.128, 0.098, 0.059);
  }
  body(m, blue, [0, 1.483, 0], [0.597, 0.165, 0.476], 0.586);
  body(m, gold, [0, 1.377, 0], [0.612, 0.044, 0.507], 0.56);
  if (child) flames(m);
  else {
    for (const s of sides) {
      shape(
        m,
        gold,
        [
          [s * 0.288, 1.453, 0.311, 0.084],
          [s * 0.436, 1.636, 0.282, 0.075],
          [s * (general ? 0.528 : 0.661), 1.867, 0.181, 0.046],
          [s * (general ? 0.672 : 0.69), 1.916, 0.163, 0.009],
        ],
        true,
      );
      m.ell(blue, s * 0.545, 1.12, 0.005, 0.094, 0.203, 0.254);
    }
    m.ell(gold, 0, 1.609, 0.397, 0.144, 0.092, 0.061);
  }
  for (const s of sides) {
    const x = s * (general ? 0.801 : 0.595),
      y = general && s === 1 ? (boss ? 1.043 : 1.218) : general ? 0.713 : 0.489;
    m.part(13);
    m.rod(child ? red : blue, [s * 0.414, 0.8, 0], [x, y, 0.214], 0.151, 0.129);
    m.ell(general ? ivory : child ? red : blue, x, y, 0.227, 0.139, 0.144, 0.133);
    if (!child) {
      for (const j of [0, 1]) m.ell(j ? red : blue, s * 0.587, 0.807 + j * 0.111, 0.033, 0.223, 0.094, 0.253);
      m.ell(gold, s * 0.588, 0.723, 0.043, 0.213, 0.049, 0.249);
    }
  }
  if (general) {
    m.part(14);
    const x = boss ? 0.921 : 0.874;
    m.rod(navy, [0.683, 0.404, 0.28], [x, 1.54, 0.241], 0.055);
    m.rod(gold, [x - 0.132, 1.462, 0.241], [x + 0.135, 1.418, 0.241], 0.043);
    shape(
      m,
      '#e4eef6',
      [
        [x, 1.462, 0.241, 0.082, 0.034],
        [x + 0.099, 1.738, 0.241, 0.112, 0.048],
        [x + 0.128, 1.941, 0.241, 0.061, 0.026],
        [x + 0.112, 2.023, 0.241, 0.008, 0.006],
      ],
      true,
    );
  } else if (warrior) {
    m.part(14);
    m.rod(navy, [0.363, 0.621, 0.279], [0.84, 0.099, 0.16], 0.063);
    m.rod(gold, [0.398, 0.457, 0.231], [0.579, 0.624, 0.231], 0.031);
  }
  return m;
}

export function armor(cherry: boolean) {
  const m = model(),
    trim = cherry ? '#d54985' : gold,
    cloth = cherry ? pink : scarlet,
    helm = cherry ? navy : '#a52317';
  boots(m, cherry ? navy : '#822718', 0.391);
  body(m, cloth, [0, 0.608, 0], [0.536, 0.379, 0.318], 0.386);
  for (const k of [0, 1, 2]) {
    body(m, trim, [0, 0.337 + 0.193 * k, 0], [0.597 - k * 0.02, 0.034, 0.349], 0.408);
    for (const i of [-2, -1, 0, 1, 2])
      m.ell(cherry ? '#ffbfd3' : red, i * 0.178, 0.439 + 0.194 * k, 0.321, 0.038, 0.044, 0.022);
  }
  const skin = body(m, '#ffe0b5', [0, 1.122, 0], [0.487, 0.331, 0.394], 0.519);
  face(m, skin, 1.152, 0.208, 0.732, cherry ? 'calm' : 'stern');
  if (!cherry) m.ell(ink, 0, 0.969, 0.356, 0.151, 0.066, 0.043);
  m.ell(helm, 0, 1.414, 0, 0.58, 0.306, 0.491);
  m.ell(helm, 0, 1.332, 0, 0.781, 0.099, 0.575);
  for (const s of sides) {
    m.rod(helm, [s * 0.46, 0.933, 0], [s * 0.49, 1.367, 0], 0.156, 0.134);
    m.rod(cloth, [s * 0.429, 0.824, 0], [s * 0.664, 0.655, 0.087], 0.149, 0.096);
    m.ell('#ffc98c', s * 0.637, 0.62, 0.099, 0.124, 0.128, 0.123);
    if (cherry) {
      blossom(m, s * 0.172, 1.658, 0.339, 0.156, gold);
    } else {
      m.ell(gold, s * 0.538, 0.834, 0, 0.183, 0.072, 0.196);
      m.rod(gold, [0, 1.598, 0.37], [s * 0.65, 1.738, 0.241], 0.098, 0.047);
      m.rod(gold, [s * 0.64, 1.724, 0.241], [s * 0.74, 1.859, 0.211], 0.073, 0.015);
    }
  }
  if (cherry) {
    m.rod('#80492e', [0.616, 0.461, 0.183], [0.887, 1.419, 0.146], 0.031, 0.02);
    m.rod('#80492e', [0.791, 1.071, 0.158], [0.985, 1.187, 0.153], 0.025, 0.014);
    blossom(m, 0.877, 1.412, 0.149, 0.142, '#fff2ec');
    blossom(m, 0.97, 1.18, 0.157, 0.084, '#ffb0c8');
  }
  return m;
}
