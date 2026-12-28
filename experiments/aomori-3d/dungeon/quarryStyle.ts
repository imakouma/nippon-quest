import type { DungeonPlan } from './plan';

function deposit(shade: number, tones: number[], soil: string, ore: number[], glow: string) {
  return { shade, tones, soil, ore, glow };
}

const gold = [0xffbb42, 0x697480, 0xffdd77, 0x474854, 0x8c9592];
const deposits: Partial<Record<DungeonPlan['id'], ReturnType<typeof deposit>>> = {
  tochigi: deposit(0x47555d, [0x819797, 0x91a6a3, 0x708786, 0x7d918d], '#837465', gold, '#ffc943b8'),
  chiba: deposit(0x60483c, [0xaa805d, 0xc89a69, 0xb1876c, 0xb6906f], '#a17753', gold, '#ffc943b8'),
  // Ogoya and Besshi expose copper and verdigris, Ikuno and Iwami carry silver in dark rock.
  ishikawa: deposit(
    0x423440,
    [0x805755, 0x83524a, 0x93615a],
    '#8d7064',
    [0xd77648, 0x429287, 0xffb772, 0x5b4850, 0x66cdb5],
    '#fa8d5ab5',
  ),
  hyogo: deposit(
    0x35415b,
    [0x586481, 0x62718a, 0x555d79],
    '#74788b',
    [0xdde7ff, 0x8c94ae, 0xf5fdff, 0x4b5060, 0x92c6de],
    '#9bccffac',
  ),
  shimane: deposit(
    0x34473d,
    [0x597066, 0x63796c, 0x647968],
    '#797a6d',
    [0xe3f6ec, 0x71888c, 0xfff9da, 0x425658, 0xb9dad4],
    '#a0f2d7ae',
  ),
  ehime: deposit(
    0x483632,
    [0x955d41, 0x93573c, 0x884c32],
    '#9c7158',
    [0xe47535, 0x479a75, 0xffb965, 0x463731, 0x73ccb0],
    '#ffa959ae',
  ),
};

export function quarryStyle(id: DungeonPlan['id']) {
  const style = deposits[id];
  if (!style) throw new Error('Missing quarry style: ' + id);
  return style;
}
