export type Point = [number, number, number];
export type Palette = { ink: number; slate: number; edge: number };
export type Strand = (
  normal: Point,
  width: number,
  thickness: number,
  tint: number,
  ...path: Point[]
) => void;
const front: Point = [0, 0, 1];

// Each cut shares Haru's hairline and little cowlick. Shape the outer locks in
// profile too, since the back is the most visible angle while walking north.
export function addHaruHaircut(style: 1 | 2 | 3, palette: Palette, strand: Strand) {
  if (style === 2) {
    spiky(palette, strand);
    return;
  }
  const long = style === 3;
  const { ink, slate, edge } = palette;
  const part = long ? -38 : -5;
  for (let i = -5; i <= 5; i++) {
    const x = Math.sin(i * 0.31);
    const z = -Math.cos(i * 0.31);
    const end = long ? -130 + 44 * x * x : -65 + 6 * x * x;
    const normal: Point = [x, 0, z];
    strand(
      normal,
      25,
      16,
      ink,
      [46 * x, 79, 49 * z - 15],
      [88 * x, 23, 94 * z - 14],
      [89 * x, -29, 88 * z - 17],
      [long ? 104 * x : 72 * x, end, long ? 95 * z - 9 : 65 * z - 10],
    );
    strand(
      normal,
      26,
      15,
      i % 2 ? slate : edge,
      [part / 2, 110, 6],
      [55 * x, 99, 52 * z - 14],
      [95 * x, 51, 91 * z - 17],
      [97 * x, 1, 97 * z - 15],
      [long ? 99 * x : 83 * x, end * 0.64, 89 * z - 14],
      [long ? 110 * x + 6 : 69 * x, end + 8 + (i % 2) * 5, long ? 97 * z - 14 : 68 * z - 14],
    );
  }
  for (const side of [-1, 1]) {
    const normal: Point = [0.82 * side, 0, 0.57];
    const end = long ? -94 : -55;
    strand(
      normal,
      29,
      17,
      ink,
      [27 * side, 96, 18],
      [74 * side, 64, 38],
      [85 * side, 14, 30],
      [77 * side, -27, 24],
      [63 * side, end, 29],
    );
    strand(
      normal,
      28,
      16,
      slate,
      [part, 107, 30],
      [61 * side, 90, 42],
      [87 * side, 43, 31],
      [91 * side, -4, 21],
      [long ? 95 * side : 74 * side, end, 22],
    );
    strand(
      normal,
      18,
      12,
      edge,
      [43 * side, 86, 46],
      [68 * side, 55, 57],
      [71 * side, 12, 50],
      [65 * side, -21, 43],
      [long ? 73 * side : 55 * side, end + 9, 40],
    );
  }
  if (long) {
    // A low side part with one broad, diagonal fringe and outward flicks.
    strand(front, 26, 16, slate, [-35, 101, 21], [14, 105, 52], [63, 78, 50], [98, 42, 24], [114, 46, 4]);
    strand(front, 28, 16, edge, [-38, 102, 36], [-4, 83, 84], [40, 56, 82], [76, 28, 55], [104, 24, 24]);
    strand(front, 21, 13, slate, [-35, 94, 46], [-24, 61, 81], [0, 32, 91], [17, 7, 79]);
    strand(front, 25, 14, edge, [-38, 102, 30], [-62, 74, 60], [-74, 40, 60], [-97, 25, 37], [-115, 28, 13]);
    strand(front, 13, 10, edge, [-28, 101, 18], [-28, 134, 5], [5, 149, -14], [36, 139, -26]);
  } else {
    // Round bob. Curve the tips in towards the cheeks instead of flaring out.
    for (const side of [-1, 1]) {
      strand(
        front,
        23,
        15,
        side < 0 ? edge : slate,
        [part, 109, 31],
        [44 * side, 82, 68],
        [61 * side, 52, 68],
        [66 * side, 8, 52],
      );
    }
    strand(front, 23, 14, edge, [-4, 111, 25], [-10, 80, 78], [4, 45, 87], [12, 3, 81]);
    strand(front, 11, 8, slate, [-6, 97, 57], [-25, 65, 82], [-44, 39, 74]);
    strand(front, 10, 9, edge, [-9, 105, 15], [-13, 135, 1], [5, 149, -9], [26, 146, -26]);
  }
}

function spiky({ ink, slate, edge }: Palette, strand: Strand) {
  for (let i = -5; i <= 5; i++) {
    const x = Math.sin(i * 0.32);
    const z = -Math.cos(i * 0.32);
    const normal: Point = [x, 0, z];
    const length = i % 2 ? 114 : 124;
    strand(
      normal,
      23,
      15,
      ink,
      [48 * x, 74, 55 * z - 18],
      [85 * x, 33, 85 * z - 16],
      [85 * x, -7, 88 * z - 18],
      [96 * x, -34 + (i % 2) * 7, 92 * z - 11],
    );
    strand(
      normal,
      25,
      16,
      i % 2 ? slate : edge,
      [-5, 104, 4],
      [57 * x, 89, 61 * z - 11],
      [93 * x, 53, 92 * z - 9],
      [length * x, 35 + (i % 2) * 12, length * z - 9],
    );
    if (i % 2 === 0) {
      strand(
        normal,
        27,
        18,
        slate,
        [4, 94, 13],
        [37 * x, 112, 39 * z - 5],
        [70 * x, 107, 61 * z - 11],
        [95 * x, 113 - i * 2, 85 * z - 15],
      );
    }
  }
  for (const side of [-1, 1]) {
    const normal: Point = [0.75 * side, 0, 0.66];
    strand(
      normal,
      21,
      14,
      ink,
      [38 * side, 80, 41],
      [70 * side, 48, 48],
      [74 * side, 15, 37],
      [65 * side, -19, 43],
    );
    strand(
      normal,
      23,
      14,
      slate,
      [27 * side, 103, 29],
      [68 * side, 76, 42],
      [90 * side, 41, 46],
      [116 * side, 20, 26],
    );
    strand(front, 19, 14, edge, [0, 108, 33], [43 * side, 94, 59], [68 * side, 72, 60], [110 * side, 78, 37]);
    strand(front, 20, 14, slate, [0, 108, 39], [32 * side, 71, 76], [53 * side, 49, 72], [68 * side, 13, 58]);
  }
  strand(front, 19, 13, edge, [-10, 110, 29], [-13, 77, 82], [-6, 44, 92], [6, 13, 83]);
  strand(front, 15, 10, slate, [-14, 92, 64], [-28, 60, 83], [-40, 28, 73]);
  strand(front, 17, 12, edge, [-14, 103, 19], [-12, 140, 0], [11, 159, -4], [35, 165, -19]);
}
