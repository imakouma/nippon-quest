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

function starRod(p: Part) {
  haft(p, c.navy, 121, c.gold);
  p.rod(c.blue, [0, 35, 0], [0, 114, 0], 9, 13);
  p.oval(c.gold, [0, 114, 0], [19, 9, 15]);
  p.add(new T.TorusGeometry(32, 5, 6, 20), c.sky, [0, 150, 0]);
  const star: Point[] = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 ? 19 : 46;
    return [Math.sin((i * Math.PI) / 5) * radius, 150 + Math.cos((i * Math.PI) / 5) * radius];
  });
  plate(p, c.gold, star, 13);
  for (const s of [-1, 1]) {
    p.add(new T.OctahedronGeometry(18).scale(1, 1, 0.65), c.cream, [0, 150, s * 7]);
    p.rod(c.gold, [s * 6, 113, 0], [s * 29, 101, 0], 7, 1);
  }
}

function ironAxe(p: Part) {
  haft(p, c.brown, 161, c.tan);
  p.box(c.slate, [9, 135, 0], [56, 42, 25], 5);
  plate(
    p,
    c.gray,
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
  for (const s of [-1, 1]) p.oval(c.silver, [0, 135, s * 13], [9, 9, 3]);
  for (const y of [96, 105, 158]) p.rod(c.amber, [0, y - 3, 0], [0, y + 3, 0], 13);
}

function bambooSpear(p: Part) {
  haft(p, c.green, 150, c.sprout);
  for (const y of [34, 77, 120]) p.rod(c.lime, [0, y, 0], [0, y + 6, 0], 12);
  p.add(new T.OctahedronGeometry().scale(15, 41, 10), c.sprout, [0, 170, 0]);
  p.rod(c.leaf, [0, 135, 0], [0, 210, 0], 10, 0.3);
  p.rod(c.red, [0, 129, 0], [0, 144, 0], 14);
  p.rod(c.red, [7, 132, 0], [32, 92, 0], 4, 8);
  p.rod(c.vermilion, [7, 134, 0], [44, 114, 0], 4, 7);
}

function windFan(p: Part) {
  haft(p, c.bark, 42, c.gold);
  function edge(i: number, r: number): Point {
    const angle = (i - 4) * 0.25;
    return [Math.sin(angle) * r, 33 + Math.cos(angle) * r];
  }
  for (let i = 0; i < 8; i++) {
    for (const [low, high, color] of [
      [40, 93, i % 2 ? c.teal : c.aqua],
      [93, 106, c.mint],
      [106, 112, c.gold],
    ] as const) {
      plate(p, color, [edge(i, low), edge(i + 1, low), edge(i + 1, high), edge(i, high)], 7);
    }
  }
  for (let i = 0; i <= 8; i++) p.rod(c.amber, [0, 33, 0], [...edge(i, 112), 0], 3.5, 4);
  p.oval(c.gold, [0, 33, 0], [14, 14, 12]);
  for (const s of [-1, 1]) p.oval(c.paper, [0, 102, s * 4], [18, 18, 3]);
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
  }
  p.add(new T.OctahedronGeometry(21), c.blue, [0, 43, 0]);
}

function thunderHammer(p: Part) {
  haft(p, c.indigo, 125, c.yellow);
  p.rod(c.ochre, [0, 39, 0], [0, 100, 0], 9, 13);
  p.box(c.indigo, [0, 127, 0], [97, 61, 49], 8);
  for (const s of [-1, 1]) {
    p.box(c.yellow, [s * 43, 127, 0], [11, 68, 53], 4);
    p.box(c.violet, [s * 54, 127, 0], [14, 65, 54], 5);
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
      s * 25,
    );
  }
}

function crescentBow(p: Part) {
  p.rod(c.indigo, [-35, 0, 0], [35, 0, 0], 10);
  for (const s of [-1, 1]) {
    const path: XYZ[] = [
      [s * 28, 0, 0],
      [s * 56, 6, 0],
      [s * 91, -10, 8],
      [s * 113, -40, 16],
    ];
    const arc = new T.CatmullRomCurve3(path.map((point) => new T.Vector3(...point)));
    p.add(new T.TubeGeometry(arc, 10, 7, 6), c.gold, [0, 0, 0]);
    p.rod(c.indigo, [s * 103, -24, 12], [s * 120, -50, 18], 10, 2);
    p.rod(c.cream, [s * 113, -40, 16], [0, -52, 14], 1.6);
    p.rod(c.lavender, [s * 27, 0, 0], [s * 39, 2, 0], 12, 10);
  }
  p.rod(c.tan, [0, -54, 14], [0, 119, 14], 4);
  p.add(new T.OctahedronGeometry().scale(14, 25, 8), c.gold, [0, 125, 14]);
}

function sakuraBrush(p: Part) {
  haft(p, c.brick, 111, c.blush);
  p.rod(c.berry, [0, 75, 0], [0, 119, 0], 13, 23);
  for (const y of [110, 118]) p.rod(c.gold, [0, y, 0], [0, y + 4, 0], 25);
  p.rod(c.paper, [0, 122, 0], [0, 148, 0], 21, 24);
  p.rod(c.ink, [0, 147, 0], [4, 178, 0], 24, 13);
  p.rod(c.ink, [4, 176, 0], [22, 198, 0], 13, 0.5);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * Math.PI) / 5;
      p.oval(c.blush, [-12 - 13 * Math.sin(a), 90 + 13 * Math.cos(a), s * 15], [9, 13, 5], a);
    }
    p.oval(c.cream, [-12, 90, s * 19], [8, 8, 4]);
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

const weapons = new Map<string, (p: Part) => void>([
  ['common-hoshi-no-tsue', starRod],
  ['common-tetsu-no-ono', ironAxe],
  ['common-take-yari', bambooSpear],
  ['common-kaze-no-ogi', windFan],
  ['common-kori-no-ken', iceSword],
  ['common-kaminari-hammer', thunderHammer],
  ['common-mikazuki-no-yumi', crescentBow],
  ['common-sakura-no-fude', sakuraBrush],
  ['common-honoo-no-tachi', flameBlade],
]);

export function addExtraWeapon(p: Part, id: string): boolean {
  const build = weapons.get(id);
  if (!build) return false;
  build(p);
  return true;
}
