import { itemIconDesign } from '../itemIconDesign';
import { Model, colors as p, cone, eyes, flower, gem, paint, ring, seedOf, sides, turn } from './miniature';
import { cuisine } from './cuisine';
import { produce } from './produce';
import { crafts } from './crafts';

function talisman(m: Model, id: string, a: number, b: number) {
  ring(m, b, 0, 0.77, 0, 0.33, 0.4);
  m.box(b, 0, -0.12, 0, 1.05, 1.29, 0.19);
  m.box(b, 0, 0.49, 0, 0.65, 0.35, 0.19);
  for (const s of sides) m.box(b, s * 0.33, 0.47, 0, 0.29, 0.28, 0.19).rotation.z = 0.79;
  m.box(a, 0, -0.118, 0.099, 0.914, 1.148, 0.034);
  m.box(a, 0, 0.485, 0.099, 0.583, 0.219, 0.034);
  m.oval(b, 0, 0.447, 0.123, 0.21, 0.107, 0.051);
  for (let j = 0; j < 2; j++) m.box(b, 0, -0.48 - 0.09 * j, 0.131, 0.64 - 0.15 * j, 0.035, 0.049);
  if (id.endsWith('sansu')) {
    m.box(b, 0, -0.014, 0.14, 0.724, 0.542, 0.065);
    m.box(a, 0, -0.014, 0.175, 0.63, 0.453, 0.031);
    for (let i = -1; i <= 1; i++) {
      m.box(b, i * 0.196, 0, 0.19, 0.028, 0.438, 0.024);
      for (const s of sides) m.oval(b, i * 0.196, s * 0.094, 0.219, 0.139, 0.104, 0.077);
    }
  } else if (id.endsWith('rika')) {
    m.part(cone, b, 0, -0.039, 0.144, 0.57, 0.563, 0.36);
    m.post(b, 0, 0.2, 0.152, 0.175, 0.21);
    m.post(b, 0, 0.305, 0.152, 0.25, 0.05);
    m.post(p.aqua, 0, -0.208, 0.151, 0.47, 0.119);
  } else if (id.endsWith('kokugo')) {
    m.beam(b, [-0.13, -0.126, 0.177], [0.21, 0.281, 0.177], 0.122);
    m.part(cone, p.ink, -0.203, -0.222, 0.19, 0.171, 0.265, 0.151).rotation.z = 2.41;
  } else if (id.endsWith('seikatsu')) {
    m.box(b, 0, -0.131, 0.144, 0.461, 0.315, 0.095);
    for (const s of sides) m.beam(b, [0, 0.233, 0.167], [s * 0.321, 0.002, 0.167], 0.086);
    m.box(p.sprout, 0, -0.167, 0.206, 0.136, 0.22, 0.031);
  } else if (id.endsWith('eigo') || id.endsWith('shakai')) {
    const map = id.endsWith('shakai');
    const count = map ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * (0.66 / count);
      m.box(b, x, 0, 0.159, 0.69 / count, 0.465, 0.041).rotation.y = (i % 2 ? 1 : -1) * 0.29;
      for (let j = -1; j <= 1; j++) m.box(a, x, 0.121 * j, 0.202, 0.458 / count, 0.033, 0.033);
    }
  } else {
    ring(m, b, 0, 0, 0.174, 0.619);
    if (id.includes('kiwami')) {
      for (const side of sides) {
        m.box(p.gold, 0, 0.31 * side, 0.189, 0.108, 0.108, 0.061).rotation.z = 0.785;
        for (let j = -1; j <= 1; j++)
          m.oval(
            p.violet,
            0.244 * side + j * 0.071,
            0.279 * side,
            0.184,
            0.121,
            j === 0 ? 0.14 : 0.089,
            0.06,
          );
      }
    } else if (id.includes('kizuna')) {
      for (const side of sides)
        ring(m, b, 0.104 * side, -0.312, 0.195, 0.198, 0.112).rotation.z = 0.314 * side;
      m.oval(p.gold, 0, -0.312, 0.21, 0.115, 0.115, 0.071);
    } else {
      for (let i = 0; i < 3; i++) {
        const t = (i * turn) / 3;
        m.oval(b, 0.31 * Math.sin(t), 0.31 * Math.cos(t), 0.19, 0.138, 0.138, 0.076);
        m.oval(
          b,
          0.31 * Math.sin(t + 0.188),
          0.31 * Math.cos(t + 0.188),
          0.187,
          0.192,
          0.064,
          0.051,
        ).rotation.z = -t - 0.257;
      }
    }
  }
  m.rotation.z = -0.15;
}

export function itemModel(item: Parameters<typeof itemIconDesign>[0]) {
  const { id } = item;
  const { shape, pal } = itemIconDesign(item);
  const a = paint(pal.a),
    b = paint(pal.b),
    c = paint(pal.c);
  const m = new Model();
  m.name = id;
  // Slight variations in proportions reflect regional varieties even for two
  // apples or cut gemstones sharing the same base colour and construction.
  const seed = seedOf(id);
  const v = (seed % 997) / 997;
  m.scale.set(0.93 + v * 0.14, 0.94 + ((seed >>> 10) % 997) * 0.00014, 1);
  if (produce(m, id, shape, a, b, v) || cuisine(m, id, shape, a, b, c, v) || crafts(m, id, shape, a, b, c, v))
    return m;
  switch (shape) {
    case 'knowledgeTalisman':
    case 'amulet':
      talisman(m, id, a, b);
      break;
    case 'drinkCan':
    case 'milk':
    case 'bottle':
    case 'elixirFlask': {
      const can = shape === 'drinkCan',
        flask = shape === 'elixirFlask';
      if (can) {
        m.post(a, 0, 0, 0, 0.78, 1.09);
        for (const s of sides) m.post(b, 0, 0.54 * s, 0, 0.806, 0.063);
        ring(m, p.slate, 0, 0.585, 0.083, 0.172, 0.25).rotation.x = Math.PI / 2;
      } else {
        m.oval(a, 0, -0.116, 0, flask ? 1 : 0.751, 0.887, flask ? 1 : 0.751);
        if (!flask) m.post(a, 0, -0.242, 0, 0.746, 0.642);
        m.post(a, 0, 0.31, 0, 0.341, 0.523);
        m.post(c, 0, 0.562, 0, 0.454, 0.168);
      }
      m.post(b, 0, -0.111, 0, flask ? 0.998 : can ? 0.793 : 0.762, 0.297);
      m.oval(c, 0, -0.11, flask ? 0.49 : 0.372, 0.169, 0.207, 0.083);
      break;
    }
    case 'shard':
    case 'pearl':
    case 'ore':
    case 'stone':
    case 'fang': {
      if (id.includes('shizuku')) {
        m.oval(a, 0, -0.178, 0, 0.94, 0.874, 0.941);
        m.part(cone, a, 0, 0.238, 0, 0.898, 0.931, 0.896);
        m.oval(p.ice, 0.224, -0.11, 0.401, 0.139, 0.236, 0.085).rotation.z = 0.24;
        const n = 3 + (seed % 4);
        for (let i = 0; i < n; i++) {
          const t = (turn * i) / n;
          m.oval(b, 0.287 * Math.cos(t), -0.238 + 0.158 * Math.sin(t), 0.357, 0.082, 0.081, 0.091);
        }
      } else if (shape === 'pearl') {
        m.oval(a, 0, 0, 0, 1, 1, 1);
        ring(m, b, 0, -0.34, 0, 0.778).rotation.x = Math.PI / 2;
      } else if (shape === 'fang') {
        m.part(cone, a, 0, -0.077, 0, 0.68, 1.174, 0.65).rotation.z = 2.78;
        m.oval(b, -0.189, 0.437, 0, 0.678, 0.259, 0.621).rotation.z = 0.355;
      } else {
        m.part(gem, a, 0, 0, 0, 0.94, 1.18, 0.986).rotation.y = 0.17 + v;
        m.part(gem, b, -0.311, -0.115, 0.097, 0.569, 0.947, 0.475).rotation.z = 0.63;
        m.part(gem, c, 0.271, -0.279, 0.156, 0.467, 0.737, 0.433).rotation.z = -0.53;
      }
      break;
    }
    case 'kokeshi':
    case 'daruma':
    case 'cow':
    case 'bear':
    case 'hina': {
      const animal = shape === 'cow' || shape === 'bear',
        wood = shape === 'kokeshi';
      m.oval(a, 0, -0.179, 0, wood ? 0.514 : 1.05, 0.95, 0.749);
      m.oval(animal ? a : p.beige, 0, 0.231, 0.063, 0.766, 0.707, 0.718);
      if (!animal) m.oval(p.ink, 0, 0.393, -0.02, 0.806, 0.476, 0.694);
      eyes(m, 0, 0.253, 0.409, 0.149);
      for (const s of sides) {
        if (animal) {
          m.oval(a, s * 0.326, 0.492, 0, 0.293, 0.281, 0.173);
          m.box(a, s * 0.242, -0.586, 0, 0.201, 0.316, 0.347);
        }
        m.oval(p.blush, s * 0.213, 0.149, 0.38, 0.111, 0.058, 0.049);
      }
      if (animal) m.oval(b, 0, 0.126, 0.445, 0.27, 0.151, 0.133);
      else flower(m, b, 0, -0.29, 0.38, 0.151);
      if (shape === 'hina') m.post(b, 0, 0.682, 0, 0.143, 0.237);
      break;
    }
    default:
      throw new Error('Unmodelled item: ' + id);
  }
  return m;
}
