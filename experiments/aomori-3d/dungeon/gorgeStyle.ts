import type { DungeonPlan } from './plan';

// The colour of the river appears in the shallows and the waterfall above them.
function valley(
  relief: 'moss' | 'columns' | 'maple' | 'steps',
  base: number,
  bank: number[],
  deep: number[],
  water: string,
  foam: string,
  slate: string[],
) {
  return {
    relief,
    base,
    bank,
    deep,
    water,
    foam,
    slate,
    current: parseInt(water.slice(1), 16),
    spray: parseInt(foam.slice(1), 16),
  };
}

const valleys: Partial<Record<DungeonPlan['id'], ReturnType<typeof valley>>> = {
  ibaraki: valley(
    'moss',
    0x334754,
    [0x66a743, 0x539e43, 0x6caa4a, 0x8ac34e],
    [0x386947, 0x497948, 0x3b7150],
    '#239ba6',
    '#55f2e6',
    ['#91a397', '#819b92', '#89a09a', '#8b9991', '#8ba49e'],
  ),
  niigata: valley(
    'columns',
    0x344259,
    [0x77869b, 0x9398a6, 0x86899b],
    [0x434f66, 0x526077],
    '#2975a2',
    '#98e1fa',
    ['#a1b1b8', '#929ea9', '#adb4b5'],
  ),
  toyama: valley(
    'steps',
    0x394c4a,
    [0x6cac47, 0x86b953, 0xadbe42],
    [0x486c43, 0x365b40],
    '#1c917a',
    '#56f7c3',
    ['#acb299', '#a4a792', '#9ead9d'],
  ),
  nagano: valley(
    'moss',
    0x415757,
    [0x7a9f61, 0x5ca25c, 0x86b46a],
    [0x335b4b, 0x256050],
    '#4cb2c5',
    '#b1fffc',
    ['#bbbcaf', '#b0b9b5', '#aebdbe'],
  ),
  mie: valley('steps', 0x35454b, [0x428949, 0x478e57, 0x6ba94a], [0x24523d, 0x315d43], '#087f86', '#86ecd6', [
    '#869f90',
    '#8a9a87',
    '#7b9387',
  ]),
  osaka: valley(
    'maple',
    0x654940,
    [0xe08935, 0xb63f27, 0xd65c2c],
    [0x753731, 0x914033],
    '#308681',
    '#95e0cd',
    ['#b4a182', '#bca685', '#aa9d88'],
  ),
  wakayama: valley(
    'steps',
    0x363f53,
    [0x457546, 0x558846, 0x709745],
    [0x2c563a, 0x25433c],
    '#2a7ca5',
    '#a5f9ff',
    ['#889a96', '#749399', '#869990'],
  ),
  hiroshima: valley(
    'maple',
    0x434750,
    [0xc89333, 0xc95e30, 0x969437],
    [0x475d37, 0x63652b],
    '#198b90',
    '#6cead8',
    ['#999d8b', '#a1a392', '#999c93'],
  ),
  tokushima: valley(
    'steps',
    0x465364,
    [0x91a1aa, 0x9ea7ad, 0x7d888f],
    [0x4e5b64, 0x5b6578],
    '#278bae',
    '#6be3fa',
    ['#a5b3bd', '#a7acb5', '#acb5b7'],
  ),
  miyazaki: valley(
    'columns',
    0x263c43,
    [0x43654e, 0x62873e, 0x4f795c],
    [0x283f41, 0x2f4e47],
    '#127478',
    '#59f8bd',
    ['#81a297', '#8da194', '#799b91'],
  ),
};

export function gorgeStyle(id: DungeonPlan['id']) {
  const style = valleys[id];
  if (!style) throw new Error('Missing gorge style: ' + id);
  return style;
}
