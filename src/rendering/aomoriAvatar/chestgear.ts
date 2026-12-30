import * as T from 'three';
import { gearPalette as c, gearPart, type XYZ } from './gearShape';

type Part = ReturnType<typeof gearPart>;
type Cut = (g: Part, body: number) => void;
const sides = [-1, 1];
const tau = Math.PI * 2;

// 衣装の上に乗る細かな刺繍や粒は、胴体より少ない分割数で作る。
function detail(g: Part, color: number, at: XYZ, size: XYZ, roll = 0, yaw = 0) {
  g.add(new T.SphereGeometry(1, 8, 5).scale(...size), color, at, roll, yaw);
}

function stitch(g: Part, color: number, radius: number, ...points: XYZ[]) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  g.add(new T.TubeGeometry(curve, points.length * 3, radius, 6), color, [0, 0, 0]);
}

// すそ、帯、鎧の段を横断面の半径・高さで指定。断面は裾から襟へたどる。
function fabric(g: Part, color: number, ...profile: [number, number][]) {
  const lathe = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    24,
  );
  g.add(lathe.scale(1, 1, 0.76), color, [0, 0, 0]);
}

function band(g: Part, color: number, y: number, r: number, h: number) {
  const edge = Math.min(2, h / 3);
  fabric(
    g,
    color,
    [r - 10, y],
    [r - 2, y],
    [r, y + edge],
    [r, y + h - edge],
    [r - 2, y + h],
    [r - 10, y + h],
  );
}

function blossom(g: Part, color: number, center: number, [x, y, z]: XYZ, size: number) {
  const dir = Math.sign(z);
  const yaw = dir * x * 0.013;
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5;
    const dx = Math.sin(a) * size * 0.55;
    detail(
      g,
      color,
      [x + dx, y + Math.cos(a) * size * 0.55, z - dx * Math.tan(yaw)],
      [size * 0.34, size * 0.55, 3.8],
      -a,
      yaw,
    );
  }
  detail(g, center, [x, y, z + dir * 2], [size * 0.31, size * 0.31, 4], 0, yaw);
}

function robe(
  pattern: 'rings' | 'waves' | 'kasuri' | 'chirimen' | 'bingata',
  collar: number,
  obi?: number,
): Cut {
  return (g, body) => {
    fabric(
      g,
      body,
      [0, 184],
      [76, 184],
      [80, 188],
      [79, 195],
      [65, 244],
      [64, 272],
      [68, 302],
      [64, 324],
      [46, 340],
      [0, 345],
    );
    band(g, collar, 185, 81, 7);
    // 着物は右前の打ち合わせと背中の帯結び。はっぴは襟を裾までまっすぐ垂らす。
    for (const side of sides) {
      if (obi) {
        stitch(
          g,
          collar,
          8,
          [side * 38, 336, 21],
          [side * 26, 321, 45],
          [0, 292, side * 4 + 52],
          [-side * 22, 266, 45],
        );
        g.box(obi, [side * 20, 256, -57], [42, 32, 21], 8, side * 0.19, side * 0.3);
      } else {
        stitch(
          g,
          collar,
          7,
          [side * 31, 336, 25],
          [side * 23, 316, 48],
          [side * 15, 275, 48],
          [side * 13, 241, 49],
          [side * 13, 190, 60],
        );
      }
    }
    if (obi) {
      band(g, obi, 240, 70, 32);
      band(g, pattern === 'chirimen' ? c.berry : c.white, 253, 72, 6);
      g.box(obi, [0, 256, -65], [18, 30, 18], 6);
    }
    for (const face of sides) {
      for (const y of [214, 295]) {
        for (const side of sides) {
          const x = side * 40;
          const z = face * (y === 214 ? 48 : 42);
          if (pattern === 'rings') {
            for (const n of sides) {
              const ringX = x + n * 5;
              const ringY = y + side * n * 10;
              const r = y === 214 ? 79 - ((ringY - 195) * 14) / 49 : 64 + ((ringY - 272) * 4) / 30;
              g.add(
                new T.TorusGeometry(7.5, 3, 6, 14),
                c.sky,
                [ringX, ringY, face * (0.76 * Math.sqrt(r * r - ringX * ringX) + 1)],
                0,
                face * side * 0.51,
              );
            }
          } else if (pattern === 'waves') {
            for (const offset of [0, 9]) {
              stitch(
                g,
                c.sky,
                3,
                [side * 22, y + offset - 5, z + face * 8],
                [x, y + offset + 6, z],
                [side * 56, y + offset - 5, z - face * 10],
              );
            }
          } else if (pattern === 'kasuri') {
            for (const n of sides) {
              const dx = side * n * 8;
              detail(g, c.white, [x + dx, y, z - n * face * 5], [5, 10, 3], 0.64, side * face * 0.5);
              detail(g, c.white, [x, y + 12 * n, z], [5, 9, 3], 0.64, side * face * 0.5);
            }
          } else {
            const color =
              pattern === 'bingata' ? (side === 1 ? c.red : c.azure) : side === 1 ? c.blush : c.white;
            blossom(g, color, c.gold, [x, y, z], 15);
          }
        }
      }
    }
  };
}

const towel: Cut = (g, body) => {
  // 肩に巻いたタオルの下に、厚みを持たせた背中側の垂れを重ねる。
  fabric(g, body, [0, 188], [73, 188], [76, 192], [63, 279], [76, 316], [55, 339], [0, 342]);
  band(g, c.sky, 213, 75, 10);
  band(g, c.sky, 298, 74, 10);
  g.box(body, [0, 252, -44], [161, 160, 32], 15);
  for (const y of [208, 303]) g.box(c.sky, [0, y, -58], [151, 11, 7], 3);
  for (const side of sides) g.oval(body, [31 * side, 323, 43], [45, 20, 21], side * 0.28);
  g.oval(c.azure, [0, 311, 59], [12, 12, 7]);
  for (let x = -66; x <= 66; x += 12) g.rod(c.paper, [x, 176, -45], [x, 164, -47], 4, 2);
};

function armor(crest: 'apple' | 'porcelain' | 'lacquer', trim: number, shade: number): Cut {
  return (g, body) => {
    fabric(g, shade, [0, 188], [76, 188], [63, 279], [65, 318], [49, 341], [0, 344]);
    for (const [y, r] of [
      [187, 83],
      [216, 78],
      [245, 74],
    ] as const) {
      fabric(g, body, [r - 16, y], [r, y], [r, y + 6], [r - 6, y + 27], [r - 14, y + 27]);
      band(g, trim, y, r + 2, 7);
    }
    fabric(g, body, [60, 272], [72, 274], [76, 306], [69, 327], [45, 341], [0, 342]);
    band(g, trim, 331, 66, 7);
    for (const side of sides) {
      g.box(shade, [side * 76, 303, 0], [56, 41, 85], 15, -side * 0.36);
      g.box(trim, [side * 76, 319, 0], [59, 21, 88], 10, -side * 0.36);
    }
    for (const face of sides) {
      stitch(g, trim, 5, [0, 190, face * 63], [0, 250, face * 57], [0, 300, face * 58], [0, 332, face * 49]);
      for (const side of sides) {
        for (let i = 0; i < 3; i++)
          detail(
            g,
            crest === 'porcelain' ? c.azure : c.gold,
            [side * 42, 203 + i * 29, face * (51 - i * 4)],
            [5, 5, 5],
          );
      }
      if (crest === 'porcelain') {
        for (const side of sides) blossom(g, c.blue, c.azure, [side * 30, 301, face * 52], 18);
      } else if (crest === 'lacquer') {
        // 輪島塗の金の蒔絵を、漆黒の胸板と背板の両面に置く。
        for (const side of sides) {
          for (let i = 0; i < 3; i++)
            detail(
              g,
              c.gold,
              [side * (18 + i * 12), 290 + i * 9, face * (56 - i * 4)],
              [4, 12, 4],
              side * 0.43,
              face * side * 0.38,
            );
        }
      } else {
        for (const side of sides) g.oval(c.red, [side * 10, 298, face * 61], [17, 23, 10], -side * 0.31);
        detail(g, c.white, [-14, 307, face * 70], [3, 6, 2], -0.38);
        detail(g, c.leaf, [9, 323, face * 62], [13, 6, 5], 0.45);
      }
    }
  };
}

function fruit(kind: 'apple' | 'mikan' | 'pear' | 'mango' | 'mochi', shine: number, speck?: number): Cut {
  return (g, body) => {
    // 表皮と模様で同じ曲面を参照。りんごは肩を張り、梨は下側をふくらませる。
    const width = kind === 'mango' ? 86 : kind === 'mikan' ? 101 : 95;
    const height = kind === 'mochi' || kind === 'mikan' ? 80 : 87;
    const taper = kind === 'pear' ? -0.23 : kind === 'apple' ? 0.16 : 0;
    function surface(x: number, y: number, z: number): XYZ {
      const r = 1 + taper * y;
      return [x * width * r + (kind === 'mango' ? 19 * y : 0), 264 + height * y, z * 77 * r];
    }
    function shell(color: number, start: number, end: number) {
      const sphere = new T.SphereGeometry(1, 28, 16, 0, tau, start, end - start);
      const pos = sphere.getAttribute('position');
      for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...surface(pos.getX(i), pos.getY(i), pos.getZ(i)));
      sphere.computeVertexNormals();
      g.add(sphere, color, [0, 0, 0]);
    }
    if (kind === 'mango' || kind === 'mochi') {
      const seam = kind === 'mango' ? 1.88 : 2.18;
      shell(body, 0, seam);
      shell(kind === 'mango' ? c.orange : c.paper, seam, Math.PI);
    } else shell(body, 0, Math.PI);
    for (const face of sides) {
      const spot = (x: number, y: number) => surface(x, y, face * Math.sqrt(1 - x * x - y * y));
      detail(g, shine, spot(-0.45, 0.45), [8, 15, 5], -0.65, -face * 0.46);
      detail(g, shine, spot(-0.6, 0.25), [4, 5, 4]);
      if (speck) {
        for (let row = 0; row < 3; row++) {
          for (let i = 0; i < 5; i++) {
            const x = (i - 2) * 0.33 + (row % 2 ? 0.11 : 0);
            const y = (row - 1) * 0.36 + 0.08 * Math.cos(3 * i + row);
            if (x < -0.25 && row === 2) continue;
            const r = kind === 'mochi' ? 8 : 4;
            detail(g, speck, spot(x, y), [r, r * 0.8, 4], i, face * x);
          }
        }
      }
      if (kind !== 'mango' && kind !== 'mochi') {
        g.rod(c.brown, spot(0.28, 0.65), [48, 336, face * 50], 5, 4);
        g.oval(c.leaf, [63, 332, face * 49], [25, 11, 8], 0.43);
        g.rod(c.green, [42, 323, face * 55], [78, 339, face * 55], 2, 1);
      }
    }
  };
}

const straw: Cut = (g, body) => {
  fabric(g, body, [0, 184], [72, 184], [68, 319], [62, 338], [0, 345]);
  for (let i = 0; i < 28; i++) {
    const a = (i * tau) / 28;
    const at = (r: number, y: number): XYZ => [r * Math.sin(a), y, 0.76 * r * Math.cos(a)];
    stitch(
      g,
      i % 2 ? c.tan : c.sand,
      8,
      at(80, 181),
      at(71, 214),
      at(78, 268),
      at(67, 309),
      at(74, 333),
      at(56, 334),
    );
  }
  for (const y of [210, 305]) {
    const radius = y === 210 ? 85 : 81;
    band(g, c.brown, y - 6, radius, 14);
    band(g, c.tan, y - 1, radius + 1, 4);
    for (const side of sides) detail(g, c.brown, [side * 7, y - 9, radius * 0.76], [5, 17, 6], side * 0.38);
  }
};

const castella: Cut = (g, body) => {
  g.box(body, [0, 258, 0], [168, 144, 115], 16);
  g.box(c.brown, [0, 327, 0], [170, 27, 116], 12);
  g.box(c.ochre, [0, 198, 0], [168, 14, 114], 6);
  g.box(c.paper, [0, 187, 0], [171, 16, 117], 7);
  for (const face of sides) {
    for (let i = 0; i < 11; i++) {
      const r = 2 + (i % 4);
      detail(g, c.ochre, [Math.sin(7 * i) * 62, 226 + ((i * 31) % 74), face * 57], [r, r * 0.9, 2]);
    }
  }
};

function pancake(sauce: boolean): Cut {
  return (g, body) => {
    // 丸い生地の厚い側面を、両面の薄い焼き目で挟む。
    const crust = new T.LatheGeometry(
      [
        [0, -54],
        [84, -54],
        [92, -47],
        [97, -30],
        [98, 0],
        [97, 30],
        [92, 47],
        [84, 54],
        [0, 54],
      ].map(([radius, z]) => new T.Vector2(radius, z)),
      32,
    );
    g.add(crust.scale(1, 1, 0.88).rotateX(Math.PI / 2), body, [0, 264, 0]);
    for (const face of sides) {
      g.add(new T.SphereGeometry(1, 24, 12).scale(94, 83, 15), c.brown, [0, 264, face * 47]);
      g.add(new T.SphereGeometry(1, 24, 12).scale(89, 79, 15), body, [0, 264, face * 52]);
      if (sauce) {
        g.add(new T.SphereGeometry(1, 24, 12).scale(83, 55, 17), c.bark, [0, 282, face * 56]);
        const topping = (x: number, y: number): XYZ => [
          x,
          y,
          face * (56 + 17 * Math.sqrt(1 - (x / 83) ** 2 - ((y - 282) / 55) ** 2)),
        ];
        for (const x of [-48, -16, 16, 48]) {
          const d = Math.abs(x) === 48 ? 19 : 33;
          stitch(
            g,
            c.cream,
            4,
            topping(x - d * 0.72, 282 - d),
            topping(x, 282),
            topping(x + d * 0.72, 282 + d),
          );
        }
        for (let i = 0; i < 7; i++)
          detail(g, c.leaf, topping((i - 3) * 17, 273 + Math.sin(i * 3.7) * 21), [6, 3, 3], i);
      } else {
        g.box(c.forest, [0, 254, face * 63], [45, 137, 15], 7);
        for (const side of sides) {
          for (let i = 0; i < 5; i++) {
            const x = 45 + 12 * Math.cos(i * 3);
            detail(
              g,
              c.brown,
              [side * x, 221 + i * 22, face * (63 - (x - 45) * 0.17 - 0.9 * (i - 2) ** 2)],
              [6, 5, 4],
              i,
            );
          }
        }
      }
    }
  };
}

// 色は costumes.ts の各地方の本来の地色を、袖と胴の両方に使う。
const wardrobe = new Map<string, [number, Cut]>([
  ['aomori-ringo-no-yoroi', [c.red, armor('apple', c.gold, c.brick)]],
  ['aomori-meisan-ringo', [c.red, fruit('apple', c.white)]],
  ['miyagi-meisan-zunda', [c.lime, fruit('mochi', c.sprout, c.leaf)]],
  ['ibaraki-meisan-natto', [c.sand, straw]],
  ['saitama-meisan-soka-senbei', [c.amber, pancake(false)]],
  ['ishikawa-meisan-wajimanuri', [c.night, armor('lacquer', c.brick, c.ink)]],
  ['aichi-meisan-arimatsu-shibori', [c.blue, robe('rings', c.white)]],
  ['shiga-meisan-omi-jofu', [c.sky, robe('kasuri', c.navy, c.navy)]],
  ['kyoto-meisan-tango-chirimen', [c.berry, robe('chirimen', c.white, c.gold)]],
  ['wakayama-meisan-arida-mikan', [c.orange, fruit('mikan', c.cream, c.apricot)]],
  ['tottori-meisan-nijisseiki-nashi', [c.sprout, fruit('pear', c.white, c.sand)]],
  ['hiroshima-meisan-okonomiyaki', [c.amber, pancake(true)]],
  ['tokushima-meisan-aizome', [c.navy, robe('waves', c.white)]],
  ['ehime-meisan-imabari-towel', [c.white, towel]],
  ['saga-meisan-aritayaki', [c.white, armor('porcelain', c.blue, c.cloud)]],
  ['nagasaki-meisan-castella', [c.yellow, castella]],
  ['miyazaki-meisan-miyazaki-mango', [c.vermilion, fruit('mango', c.cream)]],
  ['okinawa-meisan-bingata', [c.yellow, robe('bingata', c.red, c.red)]],
]);

export function sleeveColor(id: string): number | undefined {
  return wardrobe.get(id)?.[0];
}

export function chestgear(id: string): T.Mesh | undefined {
  const entry = wardrobe.get(id);
  if (!entry) return;
  const g = gearPart();
  entry[1](g, entry[0]);
  return g.finish();
}
