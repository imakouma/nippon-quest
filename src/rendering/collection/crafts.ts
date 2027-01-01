import { colors as p, cone, flower, ring, sides, turn, type Model } from './miniature';
import type { ItemShape } from '../itemIconDesign';

export function crafts(m: Model, id: string, shape: ItemShape, a: number, b: number, c: number, v: number) {
  switch (shape) {
    case 'pot':
    case 'lacquer':
    case 'kettle':
    case 'glass':
    case 'jar':
    case 'lantern':
    case 'woodbox': {
      const flat = shape === 'lacquer',
        straight = shape === 'glass' || shape === 'woodbox';
      const h = flat ? 0.63 : 1;
      if (straight) m.post(a, 0, 0, 0, 0.884, h);
      else m.oval(a, 0, 0, 0, flat ? 1.29 : 1.072, h, 0.992);
      const width = flat ? 1.14 : straight ? 0.932 : 0.678;
      for (const s of sides) m.post(b, 0, s * h * 0.421, 0, width, 0.106);
      m.post(a, 0, h * 0.452, 0, width * 0.842, 0.076);
      if (shape === 'pot' || shape === 'glass') m.post(p.slate, 0, h * 0.497, 0, width * 0.735, 0.02);
      for (let i = 0; i < 10; i++) {
        const t = (turn * i) / 10;
        const radius = flat ? 0.606 : straight ? 0.454 : 0.512;
        m.oval(
          i % 2 ? b : c,
          Math.sin(t) * radius,
          Math.sin(t * 4) * 0.072,
          Math.cos(t) * radius,
          0.103,
          0.115 + v * 0.159,
          0.097,
        ).rotation.z = t;
      }
      if (shape === 'lantern' || shape === 'kettle') ring(m, b, 0, 0.331, 0, 0.822, 0.991);
      if (shape === 'kettle') {
        m.post(b, 0, 0.525, 0, 0.21, 0.129);
        m.part(cone, a, 0.53, 0.129, 0, 0.427, 0.635, 0.426).rotation.z = -0.71;
      }
      if (shape === 'jar') m.post(c, 0, 0.513, 0, 0.76, 0.118);
      break;
    }
    case 'inkstick':
    case 'inkstone':
    case 'carving':
    case 'mosaic':
    case 'paper':
    case 'cloth':
    case 'stripes':
    case 'goldleaf': {
      for (let i = 0; i < 3; i++)
        m.box(
          i === 1 ? b : a,
          0.05 * i,
          -0.047 * i,
          0.081 * i,
          shape === 'inkstick' ? 0.414 : 0.928,
          1.1,
          0.101,
        ).rotation.z = (i - 1) * 0.139;
      if (shape === 'inkstone') m.oval(b, 0.09, -0.243, 0.233, 0.72, 0.611, 0.073);
      else if (shape === 'stripes' || shape === 'paper') {
        for (let i = -2; i <= 2; i++)
          m.box(b, 0.09, i * 0.162 - 0.083, 0.238, 0.78, 0.044, 0.041).rotation.z = 0.14;
      } else
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) {
            const x = 0.088 + i * (shape === 'inkstick' ? 0.074 : 0.25);
            m.box((i + j) % 2 ? b : c, x, j * 0.289 - 0.085, 0.235, 0.108, 0.107, 0.03).rotation.z = 0.79;
          }
      break;
    }
    case 'abacus':
      for (const s of sides) {
        m.box(a, 0.598 * s, 0, 0, 0.094, 0.912, 0.137);
        m.box(a, 0, s * 0.426, 0, 1.215, 0.097, 0.134);
      }
      m.box(a, 0, 0.113, 0, 1.22, 0.045, 0.131);
      for (let i = -2; i <= 2; i++) {
        m.post(p.bark, i * 0.212, 0, 0, 0.036, 0.825);
        for (const h of [0.256, -0.041, -0.189, -0.325]) m.oval(b, i * 0.212, h, 0, 0.214, 0.131, 0.207);
      }
      break;
    case 'log':
    case 'charcoal':
    case 'rush':
    case 'whisk':
    case 'brush':
    case 'feather': {
      if (shape === 'brush') {
        m.post(a, 0, 0.17, 0, 0.213, 1.025);
        m.post(b, 0, -0.337, 0, 0.231, 0.201);
        m.part(cone, p.ink, 0, -0.638, 0, 0.243, 0.419, 0.253).rotation.z = Math.PI;
      } else if (shape === 'feather') {
        m.post(c, 0, 0, 0, 0.038, 1.51);
        for (const s of sides)
          for (let i = 0; i < 6; i++)
            m.oval(s === 1 ? a : b, s * 0.127, i * 0.158 - 0.309, 0, 0.191, 0.471, 0.105).rotation.z =
              -s * 0.63;
      } else {
        const n = shape === 'log' ? 3 : shape === 'charcoal' ? 4 : 12;
        for (let i = 0; i < n; i++) {
          const t = (turn * i) / n,
            r = shape === 'whisk' ? 0.172 : 0.237;
          const h = 1.156 + 0.167 * Math.sin(t + v);
          const piece = m.post(a, r * Math.cos(t), 0, r * Math.sin(t), n < 5 ? 0.398 : 0.104, h);
          if (shape === 'whisk') piece.rotation.z = -0.29 * Math.cos(t);
          if (n < 5) m.post(b, piece.position.x, h * 0.5, piece.position.z, 0.293, 0.017);
        }
        m.post(n < 5 ? p.tan : b, 0, -0.129, 0, n < 5 ? 0.854 : 0.605, 0.151);
      }
      m.rotation.z = -0.65;
      break;
    }
    case 'glasses':
    case 'scissors':
      for (const s of sides) {
        if (shape === 'glasses') {
          ring(m, a, 0.358 * s, 0, 0, 0.586, 0.507);
          m.beam(a, [0.633 * s, 0, 0], [0.611 * s, -0.1, -0.741], 0.054);
          m.box(a, 0, 0.071, 0, 0.236, 0.065, 0.044);
        } else {
          ring(m, a, -0.476, s * 0.186, 0, 0.392, 0.316);
          m.beam(p.silver, [-0.333, s * 0.127, 0], [0.697, -s * 0.187, 0], 0.097);
          m.oval(p.ink, 0.047, 0, 0.061, 0.109, 0.111, 0.097);
        }
      }
      m.rotation.z = 0.362;
      break;
    case 'fan':
    case 'bow':
    case 'necklace':
    case 'koma': {
      if (shape === 'fan') {
        m.post(p.tan, 0, -0.342, 0, 0.089, 0.963);
        if (id.includes('kazaguruma'))
          for (let i = 0; i < 4; i++) {
            const t = (turn * i) / 4;
            m.box(
              i % 2 ? a : b,
              0.251 * Math.sin(t),
              0.28 + 0.251 * Math.cos(t),
              0,
              0.29,
              0.492,
              0.089,
            ).rotation.z = 0.362 - t;
          }
        else {
          m.oval(a, 0, 0.231, 0, 1.106, 1.027, 0.186);
          flower(m, b, 0, 0.235, 0.103, 0.321);
        }
      } else if (shape === 'bow') {
        m.post(b, 0, 0, 0, 0.037, 1.641);
        for (let i = 0; i < 12; i++)
          m.beam(
            a,
            [0.374 * Math.sin((i * Math.PI) / 12), i * 0.136 - 0.816, 0],
            [0.374 * Math.sin(((i + 1) * Math.PI) / 12), (i + 1) * 0.136 - 0.816, 0],
            0.077,
          );
        m.rotation.z = -0.58;
      } else if (shape === 'necklace') {
        for (let i = 0; i < 15; i++)
          m.oval(
            i % 2 ? a : b,
            0.487 * Math.sin((i * turn) / 15),
            0.521 * Math.cos((i * turn) / 15),
            0,
            0.214,
            0.224,
            0.221,
          );
        m.oval(c, 0, -0.612, 0.106, 0.293, 0.391, 0.263).rotation.z = -0.428;
      } else {
        m.part(cone, a, 0, -0.107, 0, 1.124, 0.759, 1.124).rotation.z = Math.PI;
        m.post(p.red, 0, 0.291, 0, 1.118, 0.074);
        m.post(b, 0, 0.412, 0, 0.158, 0.352);
        m.rotation.z = 0.4;
      }
      break;
    }
    default:
      return false;
  }
  return true;
}
