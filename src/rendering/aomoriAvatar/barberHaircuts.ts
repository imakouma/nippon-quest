import type { Palette, Point, Strand } from './haruHaircuts';

type Oval = (at: Point, size: Point, tint: number) => void;
const front: Point = [0, 0, 1];
const cord = 0x1e7776;
const bead = 0xffbf5f;

export function addBarberHaircut(style: 4 | 5 | 6 | 7, palette: Palette, strand: Strand, oval: Oval) {
  const { ink, slate, edge } = palette;
  // Cover the hairline behind the parted fringe, especially in profile.
  oval([0, 69, 26], [77, 46, 54], ink);
  if (style === 7) {
    waves(palette, strand);
    return;
  }

  // Draw the nape towards the tie, keeping the sideburns and the ears clear of the eyes.
  for (let i = -5; i <= 5; i++) {
    const x = Math.sin(i * 0.31),
      z = -Math.cos(i * 0.31);
    const normal: Point = [x, 0, z];
    strand(
      normal,
      21,
      13,
      ink,
      [48 * x, 59, 54 * z - 14],
      [87 * x, 18, 89 * z - 15],
      [78 * x, -20, 80 * z - 17],
      [51 * x, -51, 55 * z - 13],
    );
    strand(
      normal,
      25,
      13,
      i % 2 ? slate : edge,
      [56 * x, -40, 61 * z - 15],
      [88 * x, 1, 89 * z - 15],
      [91 * x, 39, 90 * z - 14],
      [67 * x, 84, 66 * z - 15],
      [style === 5 ? 56 * x : 0, 107, style === 4 ? -56 : -28],
    );
  }
  for (const side of [-1, 1]) {
    const n: Point = [0.73 * side, 0, 0.68];
    strand(
      n,
      25,
      15,
      ink,
      [side * 22, 92, 33],
      [side * 63, 55, 41],
      [side * 74, 14, 38],
      [side * 62, -18, 42],
    );
    strand(
      n,
      22,
      13,
      slate,
      [side * 9, 109, 29],
      [side * 62, 87, 37],
      [side * 87, 54, 36],
      [side * 88, 14, 17],
    );
    strand(
      n,
      14,
      10,
      edge,
      [side * 56, 69, 50],
      [side * 73, 36, 49],
      [side * 74, -5, 37],
      [side * 59, -32, 38],
    );
  }
  if (style === 4) {
    // Offset the high ponytail to show its ribbon and long curve from the front.
    strand(front, 27, 16, edge, [-42, 103, 35], [-4, 91, 72], [40, 64, 76], [76, 45, 55], [92, 49, 19]);
    strand(front, 20, 13, slate, [-39, 104, 24], [-32, 75, 77], [-7, 45, 88], [23, 26, 81]);
    strand(front, 22, 14, edge, [-41, 101, 34], [-58, 68, 71], [-67, 31, 60], [-80, 7, 37]);
    oval([26, 104, -65], [29, 25, 27], cord);
    oval([31, 118, -42], [12, 12, 11], bead);
    for (let i = -2; i <= 2; i++) {
      strand(
        front,
        24,
        22,
        i % 2 ? slate : edge,
        [23, 103, -70],
        [58 + i * 8, 139, -96 + i * 6],
        [99 + i * 12, 114, -125 + i * 8],
        [113 + i * 12, 49, -139 + i * 10],
        [112 + i * 13, -6 + i * 5, -143 + i * 9],
        [124 + i * 12, -55 + 6 * i * i, -140 + i * 10],
      );
    }
    strand(
      front,
      27,
      23,
      ink,
      [24, 98, -76],
      [73, 114, -102],
      [101, 69, -136],
      [95, 11, -130],
      [85, -39, -102],
    );
  } else if (style === 5) {
    for (const s of [-1, 1]) {
      strand(front, 24, 14, edge, [0, 106, 35], [s * 37, 87, 71], [s * 58, 55, 70], [s * 71, 15, 52]);
      strand(front, 16, 12, slate, [0, 106, 44], [s * 17, 76, 79], [s * 24, 43, 86], [s * 38, 28, 74]);
      oval([s * 93, 73, -25], [19, 21, 24], cord);
      oval([s * 94, 79, -4], [10, 10, 10], bead);
      strand(
        front,
        30,
        24,
        ink,
        [s * 94, 72, -35],
        [s * 121, 72, -56],
        [s * 124, 9, -65],
        [s * 120, -58, -67],
        [s * 106, -89, -61],
      );
      for (let i = -1; i <= 1; i++) {
        strand(
          front,
          23,
          18,
          i ? slate : edge,
          [s * 97, 75, -28],
          [s * (128 + i * 7), 80 + i * 9, -29 - i * 8],
          [s * (135 + i * 15), 32, -32 - i * 13],
          [s * (126 + i * 14), -30, -43 - i * 11],
          [s * (135 + i * 10), -72 + i * 6, -38 - i * 13],
          [s * (156 + i * 5), -86 + i * 10, -26 - i * 13],
        );
      }
    }
    strand(front, 13, 10, edge, [0, 105, 30], [-6, 70, 84], [4, 35, 88], [0, 13, 83]);
  } else {
    strand(front, 24, 15, slate, [15, 106, 31], [-26, 89, 71], [-54, 61, 71], [-82, 19, 43]);
    strand(front, 20, 11, edge, [20, 106, 27], [12, 76, 80], [-8, 54, 84], [-29, 40, 82]);
    strand(front, 23, 13, edge, [19, 107, 29], [49, 82, 65], [64, 47, 65], [76, 16, 49]);
    oval([0, 115, -24], [51, 14, 44], cord);
    oval([0, 140, -29], [53, 38, 46], ink);
    for (let i = -4; i <= 4; i++) {
      const a = (i * Math.PI * 2) / 9,
        x = Math.sin(a),
        z = Math.cos(a);
      strand(
        [x, 0, z],
        23,
        13,
        i % 2 ? slate : edge,
        [4, 118, -29],
        [49 * x - 14 * z, 129, 40 * z + 12 * x - 29],
        [51 * x, 151, 43 * z - 29],
        [29 * x + 15 * z, 171, 26 * z - 13 * x - 29],
        [5, 176, -30],
      );
    }
    oval([35, 119, 16], [10, 10, 11], bead);
  }
}

function waves({ ink, slate, edge }: Palette, strand: Strand) {
  for (let i = -5; i <= 5; i++) {
    const x = Math.sin(i * 0.31),
      z = -Math.cos(i * 0.31);
    const n: Point = [x, 0, z];
    const crest = 14 * Math.sin(i * 1.85);
    strand(
      n,
      29,
      20,
      ink,
      [53 * x, 68, 56 * z - 19],
      [80 * x, 29, 81 * z - 14],
      [79 * x, -43, 80 * z - 13],
      [84 * x, -116, 90 * z - 6],
    );
    strand(
      n,
      29,
      17,
      i % 2 ? slate : edge,
      [27, 106, 4],
      [54 * x, 97, 51 * z - 10],
      [97 * x, 54, 94 * z - 9],
      [105 * x + z * 9, 21 + crest, 105 * z - 13 - x * 9],
      [91 * x - z * 6, -18 + crest, 93 * z - 12 + x * 6],
      [113 * x + z * 4, -60 + crest, 111 * z - 14 - x * 4],
      [103 * x + z * 12, -95 + crest * 0.7, 98 * z - 12 - x * 12],
      [81 * x + z * 5, -107 + crest * 0.6, 84 * z - 10 - x * 5],
    );
  }
  for (const s of [-1, 1]) {
    strand(
      front,
      30,
      21,
      slate,
      [19, 101, 26],
      [s * 58, 81, 49],
      [s * 92, 31, 45],
      [s * 76, -7, 48],
      [s * 97, -43, 36],
      [s * 72, -91, 37],
      [s * 87, -106, 13],
    );
    strand(
      front,
      19,
      13,
      edge,
      [s * 51, 79, 48],
      [s * 72, 53, 60],
      [s * 75, 17, 54],
      [s * 65, -15, 42],
      [s * 80, -43, 43],
      [s * 70, -72, 44],
      [s * 54, -81, 43],
    );
  }
  strand(front, 27, 17, edge, [24, 101, 36], [0, 106, 52], [-39, 78, 78], [-76, 57, 56], [-99, 70, 24]);
  strand(front, 24, 14, slate, [27, 105, 40], [21, 78, 79], [-5, 43, 87], [-40, 35, 76], [-54, 49, 64]);
  strand(front, 22, 15, edge, [23, 105, 42], [56, 87, 65], [71, 60, 54], [97, 37, 33], [105, 45, 12]);
  strand(front, 13, 11, edge, [23, 102, 22], [34, 131, 2], [12, 147, -12], [-11, 137, -14]);
}
