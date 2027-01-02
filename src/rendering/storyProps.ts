import type * as T from 'three';
import type { StoryShot } from './storyShots';
import type { StampShape } from './storyShapes';

const gold = 0xffce61,
  wood = 0x85482a,
  paper = 0xffebc1,
  red = 0xdf4739;
const still = () => {};
export function buildStoryProp(
  { prop, id, hero, journey }: StoryShot,
  root: T.Group,
  add: StampShape,
): (seconds: number) => void {
  const plank = (x: number, y: number, z: number, w: number, h: number, d: number, roll = 0) =>
    add('block', wood, x, y, z, w, h, d, roll);
  const board = () => {
    for (const side of [-1, 1]) plank(side * 0.53, 0.59, -0.6, 0.13, 1.26, 0.12);
    plank(0, 1.32, -0.6, 1.64, 1.12, 0.12);
    add('block', paper, 0, 1.32, -0.51, 1.5, 0.98, 0.07);
  };
  const table = () => {
    plank(0, 0.61, -0.04, 1.25, 0.13, 0.83);
    for (const side of [-1, 1]) plank(side * 0.5, 0.31, -0.12, 0.12, 0.62, 0.12);
  };
  switch (prop) {
    case 'boards':
    case 'apples':
    case 'tools':
      table();
      if (prop === 'tools') {
        plank(0, 0.97, 0, 0.14, 0.63, 0.13, 0.25);
        add('block', 0x505668, -0.08, 1.25, 0, 0.63, 0.3, 0.28, 0.25);
      } else if (prop === 'boards') {
        for (let i = 0; i < 4; i++)
          add(
            'block',
            i % 2 ? 0xcb7838 : 0xedab58,
            0,
            0.74 + 0.12 * i,
            0,
            1.54 - 0.15 * i,
            0.12,
            0.36,
            0,
            0,
            0.12 * i,
          );
      } else {
        for (let i = -1; i <= 1; i++) {
          const x = i * 0.38,
            y = i === 0 ? 1.07 : 0.86;
          add('oval', red, x, y, 0, 0.4, 0.43, 0.42);
          add('oval', 0x76982f, x + 0.07, y + 0.21, 0, 0.19, 0.09, 0.08, 0.62);
        }
      }
      break;
    case 'cards':
    case 'map':
    case 'sign':
      board();
      if (prop === 'cards') {
        for (const i of [-1, 0, 1])
          add('block', [red, 0x449ac9, 0x529a5d][i + 1]!, i * 0.45, 1.32, -0.44, 0.37, 0.59, 0.07, 0.07 * i);
      } else if (prop === 'map') {
        add('oval', 0x4c9fbe, 0, 1.3, -0.43, 1.18, 0.79, 0.08);
        for (const side of [-1, 1])
          add('oval', 0x619551, side * 0.22, 1.13, -0.38, 0.16, 0.4, 0.04, side * 0.61);
      } else if (id !== 16) {
        plank(0, 1.32, -0.43, 0.93, 0.14, 0.1);
        for (const s of [-1, 1]) plank(0.33, 1.32 + s * 0.12, -0.43, 0.39, 0.13, 0.09, -s * 0.68);
      }
      break;
    case 'book':
      for (const side of [-1, 1]) {
        add('block', 0x81452e, side * 0.41, 0, 0, 0.87, 1.06, 0.12, 0, 0, -side * 0.27);
        add('block', paper, side * 0.39, 0, 0.08, 0.79, 0.98, 0.11, 0, 0, -side * 0.27);
      }
      if (journey) {
        for (const side of [-1, 1])
          for (let i = 0; i < 4; i++)
            add(
              'block',
              0xa07f5a,
              side * 0.4,
              0.27 - i * 0.16,
              0.161,
              i === 3 ? 0.31 : 0.5,
              0.029,
              0.014,
              0,
              0,
              -side * 0.27,
            );
        add('post', gold, 0.84, 0.19, 0.28, 0.085, 0.83, 0.085, -0.24);
        add('peak', wood, 0.95, 0.64, 0.28, 0.09, 0.16, 0.09, -0.24);
      }
      add('block', red, 0.16, 0.29, 0.158, 0.08, 0.53, 0.05);
      root.position.z = id === 18 ? 1 : -0.23;
      return (t) => {
        root.position.y = 1.27 + Math.sin(t * 1.5) * 0.045;
        root.rotation.y = 0.12 * Math.sin(t);
      };
    case 'gate':
      for (const side of [-1, 1])
        add('post', id === 34 || id === 33 ? red : wood, side * 2.4, 1.17, -1.8, 0.29, 2.81, 0.29);
      plank(0, 2.57, -1.8, 5.95, 0.28, 0.33);
      break;
    case 'bridge':
      for (let i = -7; i <= 7; i++) {
        const y = 0.38 + Math.cos(i * 0.22) * 0.6;
        add('block', id === 69 ? red : 0xb5773b, i * 0.42, y, -3, 0.43, 0.13, 1.1, -i * 0.06);
        if (i % 2 === 0) add('post', wood, i * 0.42, y + 0.21, -2.5, 0.1, 0.56, 0.1);
      }
      break;
    case 'boat':
    case 'barrier':
      plank(0, 0.12, -3.65, 2.72, 0.45, 0.78);
      plank(0, 1.12, -3.65, 0.09, 1.93, 0.09);
      add('block', paper, 0.57, 1.26, -3.65, 1.08, 1.23, 0.06);
      if (prop === 'barrier')
        for (let i = -3; i <= 3; i++) add('oval', 0x9be4ef, i * 0.52, 1.22, -2.32, 0.055, 2.7, 0.04, 0.22);
      return (t) => {
        root.position.y = 0.055 * Math.sin(t * 1.6);
      };
    case 'lantern':
      root.position.z = hero ? -0.53 : 0;
      add('oval', gold, 0, 0, 0, 0.74, 0.9, 0.74);
      for (let i = -2; i <= 2; i++)
        add(
          'post',
          i % 2 ? 0xffb64e : wood,
          0,
          i * 0.199,
          0,
          0.76 - 0.065 * i * i,
          0.055,
          0.76 - 0.065 * i * i,
        );
      return (t) => {
        root.position.y = 1.42 + 0.048 * Math.sin(t * 1.9);
        root.rotation.z = 0.12 * Math.cos(t * 1.9);
      };
    case 'orb':
      if (id === 25) break;
      add('oval', red, 0, 0, 0, 0.52, 0.52, 0.52);
      add('post', gold, 0, 0, 0, 0.54, 0.09, 0.54);
      add('oval', paper, 0, 0, 0.27, 0.12, 0.12, 0.04);
      return (t) => {
        root.position.y = 1.1 + 0.08 * Math.sin(t * 2);
        root.rotation.y = 0.42 * Math.sin(t);
      };
    case 'spinner':
      root.position.set(0.2, 1.32, -0.35);
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2;
        add(
          'block',
          [red, gold, 0x5996c6, 0x419966][i]!,
          0.29 * Math.cos(angle),
          0.29 * Math.sin(angle),
          0,
          0.56,
          0.22,
          0.07,
          angle - 0.32,
          0.16,
        );
      }
      add('oval', paper, 0, 0, 0.08, 0.18, 0.18, 0.13);
      return (t) => {
        root.rotation.z = t * 1.9;
      };
    case 'soup':
    case 'drum': {
      const drum = prop === 'drum';
      for (let i = 0; i < 3; i++)
        add(
          'post',
          i === 1 ? (drum ? red : 0x382e3b) : paper,
          0,
          0.53 + i * 0.27,
          -0.31,
          0.85,
          i === 1 ? 0.47 : 0.066,
          0.85,
        );
      if (drum) for (const side of [-1, 1]) plank(side * 0.19, 1.3, -0.31, 0.08, 0.64, 0.08, side * 0.66);
      else
        for (let i = -1; i <= 1; i++)
          add('oval', 0xe2f1e4, 0.19 * i, 1.29 + 0.11 * i, -0.31, 0.08, 0.21, 0.09, -0.22);
      break;
    }
    case 'fish':
      add('oval', 0x367ba1, 0, 1.21, -0.44, 0.94, 0.43, 0.4);
      add('peak', 0x25628b, -0.45, 1.21, -0.44, 0.43, 0.32, 0.15, -Math.PI / 2);
      add('oval', 0x1a2331, 0.24, 1.27, -0.23, 0.08, 0.08, 0.05);
      return (t) => {
        root.position.y = Math.sin(t * 1.8) * 0.11;
      };
    case 'branch':
    case 'moss':
      add('post', wood, 0, 0.32, -0.38, 0.27, 1.84, 0.27, 1.23);
      for (let i = -3; i <= 3; i++)
        add(
          'oval',
          id === 31 || id === 32 ? 0xf493a7 : 0x5faf52,
          i * 0.27,
          0.52 - i * 0.09,
          -0.38,
          0.4,
          0.26,
          0.4,
        );
      break;
    case 'waterfall':
      for (let i = -12; i <= 12; i++)
        add('block', i % 2 ? 0x62cddc : 0xb1eaf2, i * 0.18, 1.05, -4.6, 0.22, 2.39, 0.3, 0, -0.24);
      break;
    case 'shells':
    case 'stream':
    case 'ripple':
      for (let i = -3; i <= 3; i++)
        add(
          'oval',
          prop === 'shells' ? paper : 0xaff4f6,
          i * 0.63,
          0.11,
          -1.49 + (i % 2) * 0.11,
          0.51,
          0.09,
          0.16,
        );
      return (t) => {
        root.position.y = 0.049 * Math.sin(3 * t);
      };
  }
  return still;
}
