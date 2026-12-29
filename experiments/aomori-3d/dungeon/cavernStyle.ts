import type { DungeonPlan } from './plan';

// The walkable surface and its waterline are chosen together, including in the blue ice cave.
export function cavernStyle(id: DungeonPlan['id']) {
  switch (id) {
    case 'ehime':
      return {
        kind: 'sea',
        core: 0x1c3850,
        foot: 0x267478,
        seam: 0xa2eaca,
        cliffs: [0x698392, 0x587083, 0x47627b],
        rims: [0xc6d4bb, 0x9db7a7, 0xaac9cb],
        tones: ['#338c8a', '#499f98', '#308a90', '#5dada6'],
      };
    case 'nagasaki':
      return {
        kind: 'sea',
        core: 0x172544,
        foot: 0x215672,
        seam: 0x81cddd,
        cliffs: [0x545975, 0x624d59, 0x736875],
        rims: [0xbda798, 0x928092, 0xc5af95],
        tones: ['#30658d', '#41859e', '#3e759e', '#438da2'],
      };
    case 'yamanashi':
      return {
        kind: 'ice',
        core: 0x203660,
        foot: 0x265a97,
        seam: 0x7cdcf1,
        cliffs: [0x39527d, 0x476896, 0x415777],
        rims: [0xbcefff, 0x82d5f4, 0xace6ec],
        tones: ['#5796d1', '#77b2dc', '#68add6', '#69b3de'],
      };
    case 'fukui':
      return {
        kind: 'sea',
        core: 0x29394b,
        foot: 0x355973,
        seam: 0x9ed4da,
        cliffs: [0x796d64, 0x867b70, 0x736c66],
        rims: [0xb0a592, 0x9b9182, 0x9b918a],
        tones: ['#4a819d', '#4a8ca8', '#5b93a6', '#5189a2'],
      };
    case 'shizuoka':
      return {
        kind: 'sea',
        core: 0x4c3840,
        foot: 0x557c79,
        seam: 0x9debd0,
        cliffs: [0xb3765c, 0x9a6056, 0xaf7361],
        rims: [0xdeb37e, 0xe2b992, 0xffd29a],
        tones: ['#40a99e', '#5cbcae', '#54b8ad', '#4aafa0'],
      };
    case 'tottori':
      return {
        kind: 'sea',
        core: 0x40506a,
        foot: 0x528598,
        seam: 0xc5f0ee,
        cliffs: [0xa6a8ad, 0x8a919c, 0xb2b3af],
        rims: [0xd2d6cf, 0xefdfcc, 0xe4decd],
        tones: ['#509fba', '#50a8bd', '#60adc4', '#61a8b5'],
      };
    case 'saga':
      return {
        kind: 'sea',
        core: 0x1f243d,
        foot: 0x293961,
        seam: 0x6fbfc7,
        cliffs: [0x414663, 0x504c64, 0x363e57],
        rims: [0x667491, 0x716d8a, 0x606685],
        tones: ['#326f91', '#3d7498', '#336388', '#367390'],
      };
    case 'oita':
      return {
        kind: 'sea',
        core: 0x2a4347,
        foot: 0x3f6965,
        seam: 0x84bca4,
        cliffs: [0x837669, 0x686961, 0x7a7974],
        rims: [0x658459, 0x5b7858, 0x799557],
        tones: ['#508880', '#52937f', '#649887', '#619280'],
      };
    case 'yamagata':
      return {
        kind: 'ice',
        core: 0x4467a5,
        foot: 0x667fd1,
        seam: 0x9cdff6,
        cliffs: [0x80c5ea, 0x73a6e1, 0x8ed7eb],
        rims: [0xedffff, 0xc4e3fc, 0xe5f5fc],
        tones: ['#97c9ef', '#aedcf4', '#9fd5f1', '#a5d9ef'],
      };
    case 'akita':
      return {
        kind: 'lake',
        core: 0x262542,
        foot: 0x2c4774,
        seam: 0x436e96,
        cliffs: [0x505780, 0x48547c, 0x526688],
        rims: [0x5f7297, 0x536085, 0x4d5d85],
        tones: ['#546896', '#53759d', '#586e96', '#5c7298'],
      };
    case 'miyagi':
      return {
        kind: 'sea',
        core: 0x173750,
        foot: 0x206479,
        seam: 0x50bcba,
        cliffs: [0x345569, 0x38667a, 0x39617b],
        rims: [0x3f8390, 0x4c7f86, 0x448999],
        tones: ['#458e9a', '#4d9d9e', '#4e9a9a', '#49959a'],
      };
    default:
      throw new Error('Missing cavern style for ' + id);
  }
}
