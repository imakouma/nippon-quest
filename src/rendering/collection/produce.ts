import { colors as p, cone, flower, sides, turn, type Model } from './miniature';
import type { ItemShape } from '../itemIconDesign';

export function produce(m: Model, id: string, shape: ItemShape, a: number, b: number, v: number) {
  const leaf = (x: number, y: number, z: number, s: number, w = 0.46) => {
    m.oval(p.leaf, x, y, z, w, 0.16, 0.24).rotation.z = s * 0.43;
  };
  const stem = () => {
    m.box(p.brown, 0, 0.47, 0, 0.07, 0.32, 0.08).rotation.z = -0.27;
    leaf(0.22, 0.54, 0, 1);
  };
  switch (shape) {
    case 'fruit':
    case 'peach':
    case 'cherry':
    case 'citrus':
    case 'olive': {
      if (shape === 'cherry') {
        for (const s of sides) {
          m.oval(a, 0.28 * s, -0.21, 0.12 * s, 0.62, 0.61, 0.6);
          m.beam(p.green, [s * 0.27, 0.02, s * 0.12], [0, 0.57, 0], 0.036);
        }
        leaf(0.19, 0.56, 0, 1);
        break;
      }
      const h = shape === 'olive' || /mango|biwa/.test(id) ? 1.12 : /mikan|gaki/.test(id) ? 0.77 : 0.93;
      if (/ringo|momo|hakuto/.test(id)) {
        for (const s of sides) m.oval(a, s * 0.177, 0, 0, 0.72, h, 0.96).rotation.z = -s * 0.22;
        m.oval(a, 0, -0.09, 0, 0.87, 0.76, 0.89);
      } else m.oval(a, 0, 0, 0, shape === 'olive' ? 0.8 : 1, h, 0.97);
      stem();
      if (shape === 'citrus')
        for (let i = 0; i < 5; i++)
          m.oval(
            p.ochre,
            0.25 * (v - 0.5) + 0.064 * i,
            -0.18 + 0.026 * (i % 2),
            0.438 - 0.016 * i,
            0.032,
            0.036,
            0.036,
          );
      if (/mango-no-ami/.test(id))
        for (let i = -2; i <= 2; i++)
          m.oval(p.paper, i * 0.15, -0.09, 0.437, 0.05, 0.72, 0.08).rotation.z = 0.28;
      break;
    }
    case 'grape':
    case 'cluster':
    case 'beans':
    case 'peanut':
    case 'pod': {
      const grapes = shape === 'grape';
      if (grapes || shape === 'pod') stem();
      if (shape === 'pod') m.oval(a, -0.07, 0, -0.11, 0.76, 1.23, 0.51).rotation.z = -0.55;
      for (let i = 0; i < (grapes ? 13 : shape === 'peanut' ? 2 : shape === 'pod' ? 3 : 6); i++) {
        const t = i * 2.4;
        const r = grapes ? 0.3 - 0.018 * i : 0.3;
        const linear = shape === 'pod' || shape === 'peanut';
        const x = linear ? 0.19 * (i - 1) : Math.sin(t) * r;
        const y = linear ? 0.39 * (i - 1) : grapes ? 0.28 - i * 0.069 : 0.25 * Math.cos(t);
        m.oval(
          shape === 'pod' ? p.lime : a,
          x,
          y,
          linear ? 0.16 : Math.cos(t * 0.7) * r,
          linear ? 0.48 : 0.38,
          grapes ? 0.38 : 0.44,
          0.38,
        ).rotation.z = linear ? -0.52 : t;
      }
      break;
    }
    case 'strawberry':
    case 'pine':
    case 'melon':
    case 'watermelon': {
      const berry = shape === 'strawberry',
        pine = shape === 'pine';
      m.oval(a, 0, 0, 0, berry ? 0.82 : 1, 1.02, 0.94);
      for (let i = 0; i < 9; i++) {
        const t = (turn * i) / 9;
        if (berry || pine) {
          for (let j = -1; j <= 1; j++)
            m.oval(
              berry ? p.cream : b,
              Math.sin(t) * (berry ? 0.4 : 0.49) * (1 - j * j * 0.1),
              j * 0.23,
              Math.cos(t) * 0.46 * (1 - j * j * 0.1),
              0.073,
              0.116,
              0.072,
            );
          m.oval(
            p.leaf,
            0.17 * Math.sin(t),
            0.45,
            0.17 * Math.cos(t),
            0.19,
            pine ? 0.78 : 0.36,
            0.14,
          ).rotation.z = -Math.sin(t) * (pine ? 0.5 : 1.2);
        } else m.oval(b, 0.226 * Math.sin(t), 0, 0.226 * Math.cos(t), 0.106, 0.996, 0.574).rotation.y = t;
      }
      if (shape === 'melon') stem();
      break;
    }
    case 'herb':
    case 'leafy':
    case 'seaweed':
    case 'nori': {
      if (shape === 'nori') {
        for (let i = 0; i < 3; i++)
          m.box(i === 1 ? b : a, i * 0.14, 0, i * 0.08, 0.66, 1, 0.068).rotation.z = -i * 0.2;
        break;
      }
      const petals = /hana|komakusa|sakura/.test(id);
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.17;
        m.oval(
          petals ? p.green : i % 2 ? a : b,
          x,
          -0.121,
          0.14 * Math.cos(i * 2),
          0.33,
          0.85 - v * 0.19,
          0.18,
        ).rotation.z = -0.43 * i;
      }
      if (petals) {
        const color = /lavender/.test(id)
          ? p.lavender
          : /nemophila/.test(id)
            ? p.sky
            : /suisen/.test(id)
              ? p.cream
              : a;
        m.post(p.forest, 0, 0.01, 0, 0.047, 0.85);
        flower(m, color, 0, 0.29, 0.17, 0.37, /kiku/.test(id) ? 11 : 5);
      }
      break;
    }
    case 'root':
    case 'wasabi':
    case 'negi':
    case 'longveg':
    case 'tuber':
    case 'onion':
    case 'potato': {
      const flat = shape === 'potato' || shape === 'onion' || id.includes('sakurajima');
      const thin = shape === 'negi';
      m.oval(a, 0, 0, 0, flat ? 1 : thin ? 0.24 : 0.57, flat ? 0.85 : 1.15, flat ? 0.92 : thin ? 0.24 : 0.56);
      if (shape === 'root' || shape === 'onion')
        m.part(cone, a, 0, -0.38, 0, 0.42, 0.55, 0.42).rotation.x = Math.PI;
      if (shape === 'wasabi' || /goya/.test(id))
        for (let i = 0; i < 18; i++)
          m.oval(b, 0.23 * Math.sin(i * 2), i * 0.047 - 0.41, 0.17, 0.11, 0.1, 0.11);
      if (shape !== 'potato' && shape !== 'tuber')
        for (let i = -1; i <= 1; i++)
          m.oval(p.green, i * 0.15, 0.48, 0, 0.19, thin ? 0.84 : 0.48, 0.17).rotation.z = -0.69 * i;
      if (shape === 'tuber') {
        m.oval(b, 0.064, 0.343, 0.169, 0.387, 0.079, 0.159).rotation.z = -0.166;
        m.oval(b, -0.084, -0.203, 0.217, 0.257, 0.054, 0.118).rotation.z = 0.136;
      }
      if (shape === 'potato')
        for (let i = 0; i < 4; i++)
          m.oval(b, 0.24 * Math.sin(i * 2), 0.21 * Math.cos(i * 2), 0.39, 0.09, 0.07, 0.09);
      break;
    }
    case 'mushroom':
      m.oval(b, 0, -0.21, 0, 0.36, 0.66, 0.35);
      m.oval(a, 0, 0.16, 0, 1.1, 0.57, 1.04);
      for (const s of sides) m.box(p.beige, 0, 0.427, 0, 0.07, 0.042, 0.58).rotation.y = s * 0.7;
      break;
    case 'lotus':
    case 'cracker': {
      m.post(a, 0, 0, 0, 1, 0.24).rotation.x = Math.PI / 2;
      if (shape === 'lotus')
        for (let i = 0; i < 7; i++)
          m.post(
            b,
            0.32 * Math.sin((turn * i) / 7),
            0.32 * Math.cos((turn * i) / 7),
            0.109,
            0.16,
            0.04,
          ).rotation.x = Math.PI / 2;
      else m.box(b, 0, -0.26, 0, 0.48, 0.48, 0.3);
      break;
    }
    default:
      return false;
  }
  m.rotation.z =
    shape === 'root' || shape === 'longveg' || shape === 'negi' || shape === 'tuber'
      ? -0.52
      : (v - 0.5) * 0.29;
  return true;
}
