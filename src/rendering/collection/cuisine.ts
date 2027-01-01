import { colors as p, ring, sides, turn, type Model } from './miniature';
import type { ItemShape } from '../itemIconDesign';

export function cuisine(m: Model, id: string, shape: ItemShape, a: number, b: number, c: number, v: number) {
  switch (shape) {
    case 'soupBowl':
    case 'noodle':
    case 'riceBowl':
    case 'tea': {
      m.oval(b, 0, 0, 0, 1.24, 0.82, 1.24);
      m.post(p.paper, 0, -0.39, 0, 0.51, 0.12);
      m.post(b, 0, 0.12, 0, 1.16, 0.24);
      ring(m, p.paper, 0, 0.23, 0, 1.12).rotation.x = Math.PI / 2;
      m.post(shape === 'noodle' ? c : a, 0, 0.24, 0, 1.06, 0.036);
      if (shape === 'tea') {
        m.oval(p.green, 0.16, 0.27, 0.01, 0.29, 0.053, 0.13).rotation.y = v;
        m.oval(p.leaf, -0.06, 0.27, 0.03, 0.28, 0.059, 0.12).rotation.y = -0.63;
      } else {
        for (let i = 0; i < 13; i++) {
          const x = Math.sin(i * 2.4) * Math.sqrt(i) * 0.114,
            z = Math.cos(i * 2.4) * Math.sqrt(i) * 0.114;
          if (shape === 'noodle') ring(m, a, x, 0.31, z, 0.25, 0.17).rotation.x = 1.46;
          else m.oval(i % 4 || shape !== 'soupBowl' ? a : c, x, 0.32, z, 0.24, 0.18, 0.21);
        }
        if (shape !== 'riceBowl') {
          m.oval(p.white, -0.21, 0.39, 0.1, 0.38, 0.17, 0.37);
          m.oval(p.gold, -0.21, 0.45, 0.1, 0.23, 0.084, 0.22);
          for (let i = 0; i < 4; i++)
            m.box(p.leaf, 0.22 + i * 0.05, 0.39, 0.09 - 0.08 * i, 0.082, 0.076, 0.07);
        }
        for (const s of sides)
          m.beam(p.brown, [0.12 + s * 0.067, 0.32, -0.26], [0.68 + s * 0.07, 0.98, -0.33], 0.046);
      }
      m.rotation.x = 0.28;
      break;
    }
    case 'smallfish':
    case 'fish':
    case 'fugu':
    case 'eel': {
      const round = shape === 'fugu',
        thin = shape === 'eel';
      m.oval(a, 0, 0, 0, 1.14, round ? 1 : thin ? 0.31 : 0.61, round ? 0.93 : thin ? 0.26 : 0.5);
      m.oval(
        b,
        0,
        -(round ? 0.19 : thin ? 0.055 : 0.11),
        0,
        1.08,
        round ? 0.69 : thin ? 0.24 : 0.42,
        round ? 0.88 : thin ? 0.24 : 0.48,
      );
      for (const s of sides) m.oval(a, 0.65, s * 0.11, 0, 0.44, 0.2, 0.12).rotation.z = 0.69 * s;
      m.oval(p.paper, -0.34, 0.053, round ? 0.37 : thin ? 0.12 : 0.197, 0.18, 0.18, 0.085);
      m.oval(p.ink, -0.36, 0.058, round ? 0.41 : thin ? 0.16 : 0.242, 0.102, 0.105, 0.067);
      m.oval(a, 0.16, -0.068, round ? 0.46 : thin ? 0.14 : 0.25, 0.29, 0.18, 0.08).rotation.z = -0.5;
      if (round)
        for (let i = 0; i < 7; i++)
          m.oval(p.ink, 0.29 * Math.cos(i), 0.15 + 0.16 * Math.sin(i), 0.36, 0.074, 0.084, 0.075);
      if (shape === 'smallfish') {
        const extra = m.clone();
        extra.scale.setScalar(0.77);
        extra.position.set(-0.16, 0.54, -0.14);
        m.add(extra);
      }
      break;
    }
    case 'octopus':
    case 'squid':
    case 'crab':
    case 'shrimp': {
      const crab = shape === 'crab',
        shrimp = shape === 'shrimp';
      m.oval(a, 0, 0.15, 0, crab ? 0.96 : 0.76, crab ? 0.68 : 0.89, 0.7);
      for (const s of sides) {
        m.oval(p.paper, 0.13 * s, 0.19, 0.32, 0.18, 0.24, 0.12);
        m.oval(p.ink, 0.13 * s, 0.2, 0.38, 0.097, 0.136, 0.052);
        for (let i = 0; i < 4; i++) {
          const end = crab ? 0.75 : i * 0.15 + 0.08,
            y = crab ? -0.06 * i : -0.45;
          m.beam(
            a,
            [s * i * 0.098, -0.087, 0.053],
            [s * end, y - (crab ? i * 0.081 : 0.09 * Math.cos(i)), 0.18],
            0.106,
          );
          if (crab) m.beam(a, [s * end, y - 0.081 * i, 0.18], [s * 0.84, y - 0.081 * i - 0.18, 0.31], 0.085);
        }
        if (crab) {
          m.oval(a, s * 0.66, 0.25, 0, 0.42, 0.53, 0.39);
          m.oval(a, s * 0.58, 0.49, 0, 0.16, 0.27, 0.22).rotation.z = 0.4 * s;
        }
        if (shrimp) m.beam(a, [s * 0.15, 0.52, 0], [s * 0.57, 0.83, 0.15], 0.043);
        if (shape === 'squid') m.oval(a, s * 0.28, 0.45, 0, 0.38, 0.23, 0.26).rotation.z = -0.7 * s;
      }
      if (shrimp)
        for (let i = 0; i < 5; i++)
          m.oval(i % 2 ? a : b, 0.2 + 0.43 * Math.sin(i * 0.56), 0.04 - i * 0.12, -0.29, 0.37, 0.34, 0.29);
      break;
    }
    case 'shell':
      for (let i = -4; i <= 4; i++)
        m.oval(
          i % 2 ? a : b,
          0.27 * Math.sin(i * 0.27),
          0.3 * Math.cos(i * 0.27),
          0.11 * Math.cos(i * 0.29),
          0.21,
          0.89,
          0.29,
        ).rotation.z = -i * 0.27;
      m.box(a, 0, -0.18, 0, 0.68, 0.23, 0.34);
      break;
    case 'plateBalls':
    case 'plateDisc':
    case 'gyoza':
    case 'mochi':
    case 'sushi':
    case 'tongue':
    case 'steak': {
      m.oval(p.paper, 0, -0.19, 0, 1.46, 0.21, 1.13);
      if (shape === 'steak' || shape === 'tongue' || shape === 'plateDisc') {
        m.oval(b, 0, -0.061, 0, 1.14, 0.24, 0.82);
        m.oval(a, 0, 0.013, 0, 1.09, 0.19, 0.78);
        for (let i = -2; i <= 2; i++)
          m.box(shape === 'plateDisc' ? p.cream : b, 0.167 * i, 0.118, 0, 0.047, 0.035, 0.55).rotation.y =
            0.42;
      } else
        for (let i = 0; i < 5; i++) {
          const t = (i * turn) / 5,
            x = 0.39 * Math.sin(t),
            z = 0.3 * Math.cos(t);
          m.oval(shape === 'sushi' ? p.white : a, x, 0.04, z, 0.386, 0.36, 0.342);
          m.oval(shape === 'sushi' ? a : b, x, 0.18, z, 0.356, 0.131, 0.353);
          if (shape === 'gyoza')
            for (let j = -2; j <= 2; j++) m.oval(a, x + 0.06 * j, 0.202, z, 0.062, 0.096, 0.102);
          if (shape === 'plateBalls') m.oval(p.leaf, x, 0.249, z, 0.11, 0.034, 0.067);
        }
      m.rotation.x = 0.3;
      break;
    }
    case 'drumstick':
    case 'tanpo':
    case 'skewer':
      m.post(b, 0, 0, 0, 0.112, 1.5);
      if (shape === 'drumstick') {
        for (const s of sides) m.oval(p.white, s * 0.09, -0.72, 0, 0.21, 0.24, 0.23);
        m.oval(a, 0, 0.29, 0, 0.71, 1.02, 0.68);
      } else
        for (let i = -1; i <= 1; i++)
          m.oval(a, 0, i * 0.32 + 0.17, 0, shape === 'tanpo' ? 0.39 : 0.59, 0.43, 0.41);
      m.rotation.z = -0.71;
      break;
    case 'kamaboko':
    case 'castella':
    case 'strips':
    case 'block':
    case 'salt':
      for (let i = 0; i < 3; i++) {
        m.box(a, (i - 1) * 0.313, 0.15 * i, -0.12 * i, 0.304, 0.57, 0.75);
        m.box(b, (i - 1) * 0.313, 0.15 * i + 0.289, -0.12 * i, 0.304, 0.068, 0.755);
        if (shape === 'kamaboko')
          m.oval(p.paper, (i - 1) * 0.313, 0.15 * i - 0.05, 0.37 - 0.12 * i, 0.286, 0.51, 0.062);
      }
      break;
    default:
      return false;
  }
  if (id.includes('maguro')) m.rotation.z = 0.17;
  return true;
}
