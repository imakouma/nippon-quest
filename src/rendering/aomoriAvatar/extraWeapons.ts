import * as T from 'three';
import { gearPalette as c, type gearPart, type XYZ } from './gearShape';

type Part = ReturnType<typeof gearPart>;
type Point = [number, number];

// The palm is at the origin. Keep inlays on both faces visible as Haru turns.
function plate(p: Part, color: number, points: Point[], depth: number, z = 0) {
  const outline = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  const face = new T.ExtrudeGeometry(outline, { depth, bevelEnabled: false });
  p.add(face, color, [0, 0, z - depth / 2]);
}

function haft(p: Part, color: number, top: number, trim: number) {
  p.rod(color, [0, -39, 0], [0, top, 0], 8, 10);
  for (const y of [-36, 30]) p.rod(trim, [0, y - 4, 0], [0, y + 4, 0], 11);
}

function curve(p: Part, color: number, radius: number, path: XYZ[]) {
  const arc = new T.CatmullRomCurve3(path.map((point) => new T.Vector3(...point)));
  p.add(new T.TubeGeometry(arc, path.length * 2, radius, 5), color, [0, 0, 0]);
}

// Small applied details need fewer facets than the body of the weapon.
function bead(p: Part, color: number, at: XYZ, radii: XYZ, roll = 0) {
  p.add(new T.SphereGeometry(1, 8, 5).scale(...radii), color, at, roll);
}

function starRod(p: Part) {
  haft(p, c.ink, 121, c.gold);
  p.rod(c.ochre, [0, 35, 0], [0, 114, 0], 9, 13);
  p.oval(c.gold, [0, 114, 0], [19, 9, 15]);
  p.add(new T.TorusGeometry(32, 5, 6, 20), c.amber, [0, 150, 0]);
  const star: Point[] = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 ? 19 : 46;
    return [Math.sin((i * Math.PI) / 5) * radius, 150 + Math.cos((i * Math.PI) / 5) * radius];
  });
  plate(p, c.gold, star, 13);
  for (const s of [-1, 1]) {
    p.add(new T.OctahedronGeometry(18).scale(1, 1, 0.65), c.cream, [0, 150, s * 7]);
    p.rod(c.gold, [s * 6, 113, 0], [s * 29, 101, 0], 7, 1);
    for (const y of [53, 74, 95]) {
      p.add(new T.BoxGeometry(13, 13, 5), c.gold, [0, y, s * 11], Math.PI / 4);
    }
  }
}

function lacquerAxe(p: Part) {
  haft(p, c.ink, 161, c.red);
  p.box(c.brick, [9, 135, 0], [56, 42, 25], 5);
  plate(
    p,
    c.night,
    [
      [0, 117],
      [-19, 110],
      [-43, 92],
      [-54, 123],
      [-53, 146],
      [-42, 173],
      [-13, 154],
      [0, 153],
    ],
    20,
  );
  plate(
    p,
    c.cloud,
    [
      [-43, 92],
      [-59, 98],
      [-70, 125],
      [-69, 145],
      [-57, 168],
      [-42, 173],
      [-51, 145],
      [-52, 124],
    ],
    13,
  );
  for (const s of [-1, 1]) {
    bead(p, c.gold, [0, 135, s * 13], [9, 9, 3]);
    curve(p, c.vermilion, 3, [
      [-39, 109, s * 10],
      [-45, 134, s * 10],
      [-37, 160, s * 10],
    ]);
  }
  for (const y of [55, 83, 105, 158]) p.rod(c.red, [0, y - 3, 0], [0, y + 3, 0], 12);
}

function bambooSpear(p: Part) {
  haft(p, c.green, 125, c.sprout);
  for (const y of [34, 77, 115]) p.rod(c.lime, [0, y, 0], [0, y + 6, 0], 12);
  p.add(new T.OctahedronGeometry().scale(15, 56, 10), c.leaf, [0, 160, 0]);
  // The outer bamboo tines splay out, curling back toward the central point.
  for (let i = 0; i < 10; i++) {
    const x = Math.cos((i * Math.PI) / 5);
    const z = Math.sin((i * Math.PI) / 5);
    p.rod(c.sand, [10 * x, 120, 10 * z], [31 * x, 156, 31 * z], 3.5);
    p.rod(c.beige, [31 * x, 154, 31 * z], [22 * x, 185, 22 * z], 3.5, 1);
  }
  p.rod(c.ink, [0, 109, 0], [0, 128, 0], 15);
  p.rod(c.gold, [0, 117, 0], [0, 121, 0], 16);
}

function windFan(p: Part) {
  haft(p, c.bark, 42, c.gold);
  function edge(i: number, r: number): Point {
    const angle = (i - 4) * 0.25;
    return [Math.sin(angle) * r, 33 + Math.cos(angle) * r];
  }
  for (let i = 0; i < 8; i++) {
    for (const [low, high, color] of [
      [40, 93, i % 2 ? c.sky : c.ice],
      [93, 106, c.azure],
      [106, 112, c.gold],
    ] as const) {
      plate(p, color, [edge(i, low), edge(i + 1, low), edge(i + 1, high), edge(i, high)], 7);
    }
  }
  for (let i = 0; i <= 8; i++) p.rod(c.amber, [0, 33, 0], [...edge(i, 112), 0], 3.5, 4);
  p.oval(c.gold, [0, 33, 0], [14, 14, 12]);
  for (const s of [-1, 1]) {
    bead(p, c.red, [34, 112, s * 5], [14, 14, 3]);
    plate(
      p,
      c.blue,
      [
        [-58, 76],
        [-12, 124],
        [12, 124],
        [58, 76],
        [0, 68],
      ],
      3,
      s * 6,
    );
    plate(
      p,
      c.white,
      [
        [-31, 104],
        [-12, 124],
        [12, 124],
        [31, 104],
        [11, 110],
        [0, 101],
        [-9, 111],
      ],
      3,
      s * 8,
    );
  }
}

function iceSword(p: Part) {
  haft(p, c.navy, 47, c.sky);
  p.add(new T.OctahedronGeometry(15), c.aqua, [0, -39, 0]);
  plate(
    p,
    c.sky,
    [
      [0, 35],
      [-24, 67],
      [-15, 149],
      [0, 195],
      [15, 149],
      [24, 67],
    ],
    11,
  );
  for (const s of [-1, 1]) {
    p.add(new T.OctahedronGeometry().scale(14, 79, 8), c.ice, [0, 111, s * 5]);
    p.add(new T.OctahedronGeometry().scale(12, 35, 10), c.azure, [s * 24, 53, 0], -s * 0.94);
    p.add(new T.OctahedronGeometry().scale(10, 25, 9), c.ice, [s * 24, 79, 0], -s * 0.47);
    plate(
      p,
      c.white,
      [
        [-18, 103],
        [5, 115],
        [16, 113],
        [5, 124],
        [-18, 110],
      ],
      9,
      s * 9,
    );
  }
  p.add(new T.OctahedronGeometry(21), c.blue, [0, 43, 0]);
}

function lanternHammer(p: Part) {
  haft(p, c.ink, 125, c.gold);
  p.rod(c.brick, [0, 39, 0], [0, 100, 0], 9, 13);
  p.rod(c.brick, [-45, 127, 0], [45, 127, 0], 32);
  for (let x = -36; x <= 36; x += 12) {
    p.rod(c.red, [x - 5, 127, 0], [x + 5, 127, 0], 39 - (x * x) / 210);
  }
  for (const s of [-1, 1]) {
    p.rod(c.ink, [s * 42, 127, 0], [s * 57, 127, 0], 34);
    p.rod(c.gold, [s * 51, 127, 0], [s * 56, 127, 0], 35);
    p.rod(c.vermilion, [s * 55, 127, 0], [s * 60, 127, 0], 22);
    bead(p, c.ink, [0, 127, s * 36], [29, 31, 5]);
    plate(
      p,
      c.yellow,
      [
        [-4, 154],
        [-22, 122],
        [-4, 122],
        [-12, 99],
        [22, 135],
        [4, 135],
        [15, 154],
      ],
      4,
      s * 41,
    );
  }
}

function silverBow(p: Part) {
  p.rod(c.indigo, [-35, 0, 0], [35, 0, 0], 10);
  for (const s of [-1, 1]) {
    const path: XYZ[] = [
      [s * 28, 0, 0],
      [s * 56, 6, 0],
      [s * 91, -10, 8],
      [s * 113, -40, 16],
    ];
    curve(p, c.silver, 9, path);
    p.add(new T.OctahedronGeometry().scale(22, 14, 12), c.ice, [s * 79, -4, 5], -s * 0.36);
    p.rod(c.navy, [s * 103, -24, 12], [s * 120, -50, 18], 10, 2);
    p.rod(c.cream, [s * 113, -40, 16], [0, -52, 14], 1.6);
    p.rod(c.lavender, [s * 27, 0, 0], [s * 39, 2, 0], 12, 10);
  }
  p.rod(c.tan, [0, -54, 14], [0, 119, 14], 4);
  p.add(new T.OctahedronGeometry().scale(14, 25, 8), c.cloud, [0, 125, 14]);
}

function indigoBrush(p: Part) {
  haft(p, c.navy, 111, c.sky);
  p.rod(c.blue, [0, 50, 0], [0, 119, 0], 12, 23);
  for (const y of [110, 118]) p.rod(c.gold, [0, y, 0], [0, y + 4, 0], 25);
  p.rod(c.paper, [0, 122, 0], [0, 148, 0], 21, 24);
  p.rod(c.blue, [0, 147, 0], [4, 178, 0], 24, 13);
  p.rod(c.navy, [4, 176, 0], [22, 198, 0], 13, 0.5);
  for (const s of [-1, 1]) {
    for (const y of [73, 95]) p.box(c.ice, [0, y, s * (y === 73 ? 15 : 18)], [16, 16, 4], 1, Math.PI / 4);
    p.rod(c.azure, [s * 8, 107, 0], [s * 34, 73, 0], 6, 9);
    p.rod(c.sky, [s * 28, 80, 0], [s * 37, 69, 0], 9);
  }
}

function flameBlade(p: Part) {
  haft(p, c.brick, 37, c.gold);
  p.oval(c.ink, [0, 37, 0], [37, 9, 20]);
  p.oval(c.gold, [0, 41, 0], [31, 7, 17]);
  plate(
    p,
    c.red,
    [
      [-15, 43],
      [-12, 109],
      [-1, 164],
      [26, 199],
      [16, 161],
      [12, 110],
      [14, 43],
    ],
    11,
  );
  plate(
    p,
    c.gold,
    [
      [-15, 43],
      [-29, 97],
      [-12, 86],
      [-19, 142],
      [-6, 131],
      [1, 173],
      [26, 199],
      [1, 153],
      [-3, 102],
      [-7, 43],
    ],
    8,
  );
  for (const s of [-1, 1]) {
    plate(
      p,
      c.night,
      [
        [-31, 41],
        [-13, 71],
        [0, 61],
        [13, 71],
        [31, 41],
      ],
      5,
      s * 10,
    );
    plate(
      p,
      c.vermilion,
      [
        [-13, 71],
        [0, 61],
        [13, 71],
        [6, 50],
        [0, 59],
        [-9, 44],
      ],
      3,
      s * 13,
    );
    plate(
      p,
      c.apricot,
      [
        [-8, 47],
        [2, 96],
        [-4, 82],
        [1, 139],
        [10, 104],
        [5, 113],
        [10, 47],
      ],
      3,
      s * 6,
    );
  }
}

function lavenderSickle(p: Part) {
  haft(p, c.forest, 148, c.lavender);
  // Blade and polished cutting edge wrap around the spray of flowers.
  plate(
    p,
    c.violet,
    [
      [7, 134],
      [-18, 153],
      [-50, 156],
      [-80, 145],
      [-99, 115],
      [-93, 154],
      [-68, 178],
      [-34, 184],
      [7, 169],
    ],
    13,
  );
  plate(
    p,
    c.ice,
    [
      [7, 134],
      [-18, 153],
      [-50, 156],
      [-80, 145],
      [-99, 115],
      [-83, 134],
      [-49, 144],
      [-22, 141],
      [0, 122],
    ],
    7,
  );
  for (const i of [-1, 0, 1]) {
    p.rod(c.leaf, [0, 98, 0], [i * 32, 150, 0], 4, 2);
    for (let j = 0; j < 3; j++) {
      const x = i * (22 + j * 7);
      const y = 139 + 14 * j + (i === 0 ? 16 : 0);
      bead(p, j === 2 ? c.lavender : c.violet, [x, y, 0], [12 - j * 2, 13, 12 - j * 2], -i * 0.42);
    }
  }
  for (const s of [-1, 1]) {
    bead(p, c.lime, [s * 16, 113, 0], [8, 26, 6], -s * 0.8);
    p.rod(c.gold, [0, 102, s * 6], [s * 22, 85, s * 6], 4, 7);
  }
  p.rod(c.gold, [0, 92, 0], [0, 105, 0], 14);
}

function darumaMace(p: Part) {
  haft(p, c.bark, 110, c.gold);
  p.rod(c.ink, [0, 80, 0], [0, 94, 0], 26, 34);
  p.oval(c.red, [0, 128, 0], [47, 52, 42]);
  p.oval(c.beige, [0, 139, 26], [38, 34, 17]);
  for (const s of [-1, 1]) {
    bead(p, c.white, [s * 15, 142, 40], [12, 12, 5]);
    bead(p, c.ink, [s * 15, 142, 45], [6, 7, 3]);
    bead(p, c.ink, [s * 17, 155, 38], [15, 5, 4], s * 0.29);
    bead(p, c.ink, [s * 13, 124, 41], [14, 4, 3], -s * 0.25);
    bead(p, c.gold, [s * 25, 103, 28], [6, 14, 5], -s * 0.43);
    bead(p, c.gold, [s * 40, 126, -12], [5, 26, 6], s * 0.22);
  }
  p.add(new T.OctahedronGeometry().scale(13, 15, 6), c.gold, [0, 99, 35]);
}

function grapeStaff(p: Part) {
  haft(p, c.brown, 118, c.lime);
  curve(p, c.tan, 7, [
    [0, 99, 0],
    [38, 131, 0],
    [36, 168, 0],
    [0, 188, 0],
    [-31, 180, 0],
    [-40, 163, 0],
  ]);
  curve(p, c.green, 4, [
    [0, 191, 0],
    [27, 199, 0],
    [43, 192, 0],
    [42, 179, 0],
    [34, 185, 0],
  ]);
  for (const s of [-1, 1]) {
    bead(p, c.leaf, [s * 22, 184, 8], [28, 12, 12], s * 0.47);
    bead(p, c.lime, [s * 36, 172, 8], [19, 10, 11], -s * 0.39);
  }
  // Offset the rows in depth so the bunch keeps its volume from the side.
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col <= row; col++) {
      const x = (col - row / 2) * 25;
      const y = 112 + row * 22;
      const z = 9 - Math.abs(x) * 0.35;
      bead(p, (row + col) % 2 ? c.violet : c.indigo, [x, y, z], [16, 16, 16]);
      bead(p, c.lavender, [x - 5, y + 6, z + 13], [5, 5, 3]);
    }
  }
  bead(p, c.violet, [0, 145, -12], [22, 25, 16]);
}

function pearlTrident(p: Part) {
  haft(p, c.teal, 115, c.gold);
  p.rod(c.mint, [0, 43, 0], [0, 102, 0], 7, 14);
  for (const s of [-1, 1]) {
    curve(p, c.aqua, 8, [
      [0, 99, 0],
      [s * 28, 111, 0],
      [s * 37, 135, 0],
      [s * 38, 159, 0],
    ]);
    p.add(new T.OctahedronGeometry().scale(12, 28, 9), c.gold, [s * 38, 165, 0], -s * 0.12);
    p.rod(c.gold, [0, 91, 0], [s * 23, 123, 0], 5, 7);
  }
  p.add(new T.OctahedronGeometry().scale(14, 44, 11), c.gold, [0, 172, 0]);
  p.oval(c.paper, [0, 124, 0], [23, 23, 23]);
  for (const s of [-1, 1]) {
    bead(p, c.white, [-8, 132, s * 19], [8, 8, 5]);
    bead(p, c.blush, [6, 113, s * 17], [10, 4, 4], 0.4);
  }
}

function takoyakiPick(p: Part) {
  haft(p, c.sand, 170, c.brick);
  p.rod(c.beige, [0, 167, 0], [0, 204, 0], 8, 0.3);
  for (const y of [82, 142]) {
    p.oval(c.orange, [0, y, 0], [32, 32, 32]);
    p.oval(c.brown, [0, y + 12, 0], [33, 22, 33]);
    for (const s of [-1, 1]) {
      curve(p, c.cream, 3.5, [
        [-28, y + 14, s * 15],
        [-10, y + 21, s * 29],
        [-14, y + 5, s * 29],
        [12, y + 18, s * 31],
        [11, y + 1, s * 29],
        [27, y + 8, s * 18],
      ]);
      bead(p, c.green, [s * 23, y + 21, s * 18], [6, 4, 4], 0.4);
      bead(p, c.leaf, [0, y + 4, s * 32], [4, 6, 4], 0.9);
      bead(p, c.vermilion, [s * 20, y - 9, s * 22], [6, 4, 5], 0.4);
    }
  }
}

function sandDagger(p: Part) {
  haft(p, c.bark, 45, c.amber);
  p.oval(c.gold, [0, 42, 0], [40, 10, 14]);
  p.add(new T.OctahedronGeometry(18), c.teal, [0, 43, 0]);
  plate(
    p,
    c.ochre,
    [
      [-14, 46],
      [-33, 82],
      [-36, 112],
      [-26, 140],
      [0, 161],
      [49, 176],
      [25, 144],
      [18, 118],
      [16, 46],
    ],
    13,
  );
  plate(
    p,
    c.cream,
    [
      [-15, 46],
      [-42, 81],
      [-49, 116],
      [-39, 146],
      [-6, 169],
      [49, 176],
      [0, 158],
      [-24, 138],
      [-34, 111],
      [-31, 83],
    ],
    9,
  );
  for (const s of [-1, 1]) {
    for (const y of [79, 101, 123]) {
      curve(p, c.gold, 4, [
        [-28, y, s * 7],
        [-15, y + 7, s * 7],
        [-4, y + 5, s * 7],
        [15, y + 15, s * 7],
      ]);
    }
  }
}

function narutoRing(p: Part) {
  haft(p, c.navy, 72, c.ice);
  p.add(new T.TorusGeometry(56, 10, 6, 24), c.azure, [0, 127, 0]);
  p.add(new T.TorusGeometry(65, 4, 5, 24), c.ice, [0, 127, 0]);
  for (let i = 0; i < 3; i++) {
    const points: XYZ[] = [];
    for (let j = 0; j <= 7; j++) {
      const angle = (i * 2 * Math.PI) / 3 + j * 0.34;
      const radius = 58 - j * 7;
      points.push([Math.cos(angle) * radius, 127 + Math.sin(angle) * radius, 0]);
    }
    curve(p, c.aqua, 8, points);
    for (const s of [-1, 1])
      curve(
        p,
        c.white,
        3.5,
        points.slice(0, 5).map(([x, y]) => [x, y, s * 7]),
      );
    bead(p, c.white, points[1]!, [10, 10, 10]);
  }
}

function shisaClub(p: Part) {
  haft(p, c.brick, 120, c.gold);
  p.rod(c.ink, [0, 73, 0], [0, 99, 0], 16, 34);
  p.rod(c.gold, [0, 85, 0], [0, 92, 0], 28, 32);
  p.oval(c.vermilion, [0, 136, 0], [48, 47, 40]);
  // Terracotta curls form the mane, framing a shorter gold snout and tusks.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    bead(p, i % 2 ? c.brick : c.vermilion, [Math.cos(a) * 41, 136 + Math.sin(a) * 38, -7], [18, 18, 20]);
  }
  p.oval(c.orange, [0, 132, 27], [39, 37, 19]);
  bead(p, c.ink, [0, 112, 43], [23, 11, 5]);
  for (const s of [-1, 1]) {
    p.rod(c.brick, [s * 31, 164, 9], [s * 47, 194, 7], 17, 2);
    bead(p, c.white, [s * 17, 141, 42], [13, 12, 6]);
    bead(p, c.ink, [s * 15, 141, 47], [7, 8, 4]);
    bead(p, c.gold, [s * 19, 155, 41], [20, 7, 5], s * 0.36);
    bead(p, c.gold, [s * 11, 125, 45], [15, 10, 8]);
    p.rod(c.paper, [s * 16, 119, 48], [s * 19, 105, 48], 5, 1);
  }
  bead(p, c.ink, [0, 131, 52], [10, 7, 5]);
}

const weapons = new Map<string, (p: Part) => void>([
  ['common-hoshi-no-tsue', starRod],
  ['common-tetsu-no-ono', lacquerAxe],
  ['common-take-yari', bambooSpear],
  ['common-kaze-no-ogi', windFan],
  ['common-kori-no-ken', iceSword],
  ['common-kaminari-hammer', lanternHammer],
  ['common-mikazuki-no-yumi', silverBow],
  ['common-sakura-no-fude', indigoBrush],
  ['common-honoo-no-tachi', flameBlade],
  ['common-lavender-sickle', lavenderSickle],
  ['common-daruma-mace', darumaMace],
  ['common-grape-staff', grapeStaff],
  ['common-pearl-trident', pearlTrident],
  ['common-takoyaki-pick', takoyakiPick],
  ['common-sand-dagger', sandDagger],
  ['common-naruto-ring', narutoRing],
  ['common-shisa-club', shisaClub],
]);

export function addExtraWeapon(p: Part, id: string): boolean {
  const build = weapons.get(id);
  if (!build) return false;
  build(p);
  return true;
}
