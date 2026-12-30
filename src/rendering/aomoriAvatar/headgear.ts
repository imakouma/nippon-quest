import * as T from 'three';
import { gearPalette as paint, gearPart, type XYZ } from './gearShape';

const tau = Math.PI * 2;
const sides = [-1, 1];
const centerZ = -9;

// Keep the fringe and the hair below the ears. Tuck the upper locks (including
// the barber's topknots) into the lining of the hat on a fresh hair mesh.
export function fitHatHair(hair: T.Mesh, id: string) {
  const geometry = hair.geometry;
  const v = geometry.getAttribute('position');
  for (let i = 0; i < v.count; i++) {
    const y = v.getY(i);
    if (y <= 8) continue;
    const x = v.getX(i),
      z = v.getZ(i) - centerZ;
    // The pearl circlet is open at the top. Leave the tuft above its prongs.
    const h = id === 'mie-meisan-ago-shinju' ? y : y - Math.max(0, y - 37) * 0.59;
    const radius = Math.max(24, 98 - Math.max(0, h - 48) * 0.72);
    // Compress smoothly to keep overlapping locks from becoming coplanar.
    const distance = Math.hypot(x, z);
    const excess = distance - (radius - 14);
    const tucked = excess > 0 ? (radius - 14 * Math.exp(-excess / 14)) / distance : 1;
    const scale = T.MathUtils.lerp(1, tucked, T.MathUtils.smoothstep(y, 8, 45));
    v.setXYZ(i, x * scale, h, centerZ + z * scale);
  }
  v.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  geometry.computeBoundingBox();
}

function radial(angle: number, r: number, y: number): XYZ {
  return [Math.sin(angle) * r, y, centerZ + Math.cos(angle) * r];
}

function around(count: number, place: (angle: number, i: number) => void, offset = 0) {
  for (let i = 0; i < count; i++) place(((i + offset) * tau) / count, i);
}

// Motifs and colours follow the front/side/back designs of the regional outfits.
// The origin is between the eyes. The brim sits above the eyebrows in all poses.
export function headgear(id: string, chest?: string): T.Mesh | undefined {
  const { add, rod, oval, box, finish } = gearPart();
  const { ink, white, gold, red, leaf, green, brown, cream, vermilion, navy, beige } = paint;

  function ring(color: number, y: number, radius: number, width: number) {
    add(new T.TorusGeometry(radius, width, 6, 32).rotateX(Math.PI / 2), color, [0, y, centerZ]);
  }
  function vessel(color: number, ...profile: [number, number][]) {
    add(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        32,
      ),
      color,
      [0, 0, centerZ],
    );
  }
  function piping(color: number, width: number, points: XYZ[]) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(new T.TubeGeometry(path, Math.max(10, points.length * 2), width, 6), color, [0, 0, 0]);
  }
  function dome(color: number, rim = color, radius = 112, height = 88) {
    const top = new T.SphereGeometry(1, 32, 12, 0, tau, 0, Math.PI / 2);
    add(top.scale(radius, height, radius), color, [0, 52, centerZ]);
    oval(rim, [0, 50, centerZ], [radius, 10, radius]);
    ring(rim, 50, radius - 5, 7);
  }
  function surface(angle: number, pitch: number, offset = 0, radius = 112, height = 88) {
    return radial(angle, Math.cos(pitch) * (radius + offset), 52 + Math.sin(pitch) * (height + offset));
  }
  function sprig(y = 140) {
    rod(brown, [0, y - 6, -9], [-13, y + 27, -13], 8, 6);
    oval(leaf, [18, y + 16, -10], [30, 8, 16], 0.45, -0.2);
    rod(green, [0, y + 14, -1], [41, y + 29, -1], 3, 1);
  }
  function calyx(y: number) {
    around(6, (a, i) =>
      oval(i % 2 ? green : leaf, radial(a, 28, y - 1), [36, 9, 17], -0.27, a - Math.PI / 2),
    );
    rod(brown, [0, y, -9], [4, y + 20, -14], 9, 6);
  }
  function eyes(gap: number, y: number, z: number) {
    for (const s of sides) {
      oval(white, [s * gap, y, z], [14, 16, 11]);
      oval(ink, [s * (gap - 1), y, z + 8], [8, 10, 5]);
      oval(white, [s * gap - 3, y + 4, z + 12], [3, 3, 2]);
    }
  }
  switch (id) {
    case 'hokkaido-meisan-yubari-melon':
    case 'kumamoto-meisan-kumamoto-suika': {
      const melon = id === 'hokkaido-meisan-yubari-melon';
      dome(leaf, melon ? paint.orange : red);
      around(melon ? 12 : 10, (a) => {
        for (const s of melon ? sides : [1]) {
          const line = Array.from({ length: 13 }, (_, i) =>
            surface(a + (melon ? s * i * 0.098 : Math.sin(i * 1.9) * 0.035), 0.06 + i * 0.116),
          );
          piping(melon ? paint.sprout : paint.forest, melon ? 2.4 : 5.7, line);
        }
        if (!melon) oval(ink, radial(a, 113, 49), [4, 5, 3], 0.35, a);
      });
      if (melon) sprig();
      break;
    }
    case 'yamagata-meisan-sakuranbo':
      dome(paint.brick, red, 103, 54);
      for (const s of sides) {
        oval(red, [s * 55, 92, -9], [64, 57, 88], -s * 0.22);
        piping(green, 5.5, [
          [s * 52, 140, -9],
          [s * 27, 168, -9],
          [0, 187, -9],
        ]);
        oval(paint.apricot, [s * 52 - 20, 124, 56], [13, 7, 6], 0.46);
      }
      oval(leaf, [23, 184, -9], [30, 7, 15], -0.23);
      break;
    case 'tochigi-meisan-ichigo':
    case 'kochi-meisan-kochi-yuzu': {
      const berry = id === 'tochigi-meisan-ichigo';
      dome(berry ? red : paint.yellow);
      for (let row = 0; row < 3; row++) {
        around(
          16 - 3 * row,
          (a) => {
            oval(
              berry ? cream : paint.ochre,
              surface(a, 0.22 + 0.34 * row),
              berry ? [4, 8, 5] : [4, 4, 4],
              0.2,
              a,
            );
          },
          row / 2,
        );
      }
      if (berry) calyx(140);
      else sprig();
      break;
    }
    case 'gifu-meisan-fuyugaki':
      dome(paint.orange, paint.amber, 118, 75);
      around(4, (a) => oval(paint.orange, radial(a, 32, 78), [70, 52, 83], 0, a), 0.5);
      calyx(129);
      break;
    case 'yamanashi-meisan-budou':
      dome(paint.indigo, paint.indigo, 104, 76);
      for (let row = 0; row < 3; row++) {
        around(
          [12, 10, 6][row]!,
          (a, i) => {
            const center = radial(a, [91, 77, 43][row]!, 58 + row * 32);
            oval(i % 3 === 0 ? paint.lavender : paint.violet, center, [27, 26, 28], 0, a);
          },
          row / 2,
        );
      }
      oval(paint.violet, [0, 130, -9], [27, 25, 28]);
      sprig(153);
      break;
    case 'fukushima-meisan-akabeko':
      dome(red, ink);
      around(16, (a) => oval(gold, surface(a, 0.2), [6, 6, 4], 0, a));
      for (const s of sides) {
        oval(red, [s * 102, 99, -15], [32, 16, 19], s * 0.43);
        oval(paint.brick, [s * 105, 99, 0], [19, 9, 7], s * 0.43);
        rod(ink, [s * 59, 110, -5], [s * 83, 137, -10], 17, 11);
        rod(ink, [s * 83, 135, -10], [s * 81, 162, -7], 11, 1);
        oval(ink, radial(s * 2.65, 86, 107), [23, 18, 16], 0, s * 2.65);
      }
      eyes(35, 100, 79);
      oval(white, [0, 74, 99], [28, 13, 14]);
      for (const s of sides) oval(ink, [s * 10, 76, 112], [4, 5, 2]);
      break;
    case 'gunma-meisan-takasaki-daruma':
      dome(red, paint.brick);
      oval(red, [0, 12, -72], [104, 68, 58]);
      for (const s of sides) {
        oval(red, [s * 93, 3, 16], [23, 66, 54], 0.06 * s);
        oval(gold, [s * 96, -49, 16], [19, 10, 39]);
      }
      around(16, (a, i) => oval(gold, surface(a, 0.44), [6, 14, 8], i % 2 ? -0.55 : 0.55, a));
      break;
    case 'fukui-meisan-echizen-gani':
      dome(vermilion, paint.brick, 117, 77);
      around(13, (a) => oval(paint.brick, surface(a, 0.52, 0, 117, 77), [7, 7, 6], 0, a));
      for (const s of sides) {
        rod(vermilion, [s * 39, 104, 49], [s * 46, 147, 55], 12, 8);
        oval(ink, [s * 46, 148, 55], [13, 15, 13]);
        oval(white, [s * 46 - 4, 153, 65], [4, 5, 4]);
        rod(paint.brick, [s * 92, 62, 30], [s * 133, 87, 30], 11);
        oval(vermilion, [s * 133, 90, 30], [22, 25, 23], -s * 0.25);
        oval(vermilion, [s * 148, 113, 30], [10, 27, 17], -s * 0.28);
        oval(vermilion, [s * 122, 110, 30], [9, 20, 15], s * 0.31);
      }
      break;
    case 'hyogo-meisan-akashi-tako':
      dome(paint.berry);
      eyes(32, 99, 82);
      add(new T.TorusGeometry(13, 7, 8, 18), red, [0, 73, 106]);
      oval(paint.brick, [0, 73, 102], [10, 10, 5]);
      around(8, (a, i) => {
        const angle = 0.73 + ((a / tau) * (tau - 1.46) * 8) / 7;
        const h = i % 2 ? -14 : -30;
        piping(paint.berry, 14, [
          radial(angle, 91, 56),
          radial(angle, 107, 26),
          radial(angle, 101, h + 11),
          radial(angle, 120, h),
        ]);
        oval(paint.berry, radial(angle, 120, h), [14, 14, 14]);
        for (const y of [h, h + 21])
          oval(paint.blush, radial(angle, y === h ? 131 : 114, y), [7, 7, 4], 0, angle);
      });
      break;
    case 'yamaguchi-meisan-shimonoseki-fugu':
      dome(paint.ochre, white);
      ring(white, 60, 105, 8);
      around(12, (a) => {
        if (Math.cos(a) < 0.75) rod(paint.amber, surface(a, 0.46, -6), surface(a, 0.46, 16), 10, 1);
        rod(paint.amber, surface(a, 1.04, -6), surface(a, 1.04, 14), 8, 1);
      });
      for (const s of sides) {
        oval(paint.amber, [0, 92 + s * 14, -125], [10, 19, 32], s * 0.12);
        oval(cream, [s * 108, 78, -16], [26, 10, 22], s * 0.58);
      }
      eyes(43, 91, 82);
      oval(paint.orange, [0, 76, 101], [14, 8, 7]);
      break;
    case 'mie-meisan-ago-shinju':
      ring(paint.ochre, 50, 99, 8);
      ring(gold, 61, 99, 9);
      around(18, (a) => oval(white, radial(a, 105, 57), [7, 7, 7]));
      around(10, (a, i) => {
        const y = i === 0 ? 139 : i % 2 ? 106 : 119;
        rod(gold, radial(a, 98, 60), radial(a, 91, y), 13, 6);
        oval(white, radial(a, 91, y), [14, 15, 14]);
      });
      break;
    case 'aomori-nebuta-no-kabuto':
      dome(red, ink);
      around(12, (a) => {
        piping(
          paint.brick,
          4,
          Array.from({ length: 9 }, (_, i) => surface(a, i * 0.18)),
        );
        oval(gold, radial(a, 111, 53), [6, 6, 5], 0, a);
      });
      ring(gold, 63, 110, 4);
      oval(gold, [0, 142, -9], [21, 10, 21]);
      for (const s of sides) {
        for (let i = 0; i < 3; i++) {
          box(i === 1 ? vermilion : red, [s * (104 + i * 5), 36 - i * 24, -22], [20, 32, 119], 7, 0.22 * s);
          box(gold, [s * (111 + i * 5), 27 - i * 24, -22], [10, 6, 119], 3, 0.22 * s);
        }
        rod(gold, [0, 75, 106], [s * 44, 104, 104], 15, 13);
        rod(gold, [s * 43, 103, 104], [s * 78, 163, 91], 14, 1);
      }
      oval(gold, [0, 78, 111], [23, 24, 9]);
      oval(cream, [0, 80, 118], [14, 15, 6]);
      break;
    case 'aomori-jomon-kubikazari': {
      // The pendant rests against cloth, breastplates or a round fruit suit.
      // Its cord is shorter over the narrow shoulders of a robe.
      const round = /-(ringo|zunda|arida-mikan|nijisseiki-nashi|miyazaki-mango|okonomiyaki)$/.test(
        chest ?? '',
      );
      const robe = /-(arimatsu-shibori|omi-jofu|tango-chirimen|aizome|bingata|imabari-towel)$/.test(
        chest ?? '',
      );
      const depth = round ? 69 : robe ? 54 : 60;
      const width = robe ? 56 : 68;
      const cord: XYZ[] = [];
      around(28, (a, i) => {
        const drop = Math.max(0, Math.cos(a));
        const back = Math.max(0, -Math.cos(a));
        const point: XYZ = [Math.sin(a) * width, -84 - 44 * drop ** 3 - 16 * back, depth * drop - 67 * back];
        cord.push(point);
        oval(i % 3 === 0 ? green : paint.tan, point, [10, 10, 10]);
      });
      piping(brown, 4, [...cord, cord[0]!]);
      oval(leaf, [0, -100, -68], [15, 15, 10]);
      oval(leaf, [-7, -139, depth + 3], [15, 15, 10]);
      piping(green, 8, [
        [-13, -142, depth + 3],
        [-11, -153, depth + 3],
        [2, -159, depth + 3],
        [15, -152, depth + 3],
      ]);
      oval(leaf, [15, -152, depth + 3], [8, 8, 8]);
      oval(paint.forest, [-7, -137, depth + 12], [4, 4, 3]);
      break;
    }
    case 'shizuoka-meisan-shizuoka-cha':
      vessel(paint.sand, [0, 44], [145, 44], [146, 50], [12, 149], [0, 152]);
      around(24, (a) => rod(paint.tan, radial(a, 144, 49), radial(a, 14, 147), 3, 1));
      vessel(leaf, [131, 61], [134, 63], [113, 79], [108, 78]);
      ring(brown, 47, 144, 4);
      oval(paint.tan, [0, 150, -9], [15, 8, 15]);
      break;
    case 'fukuoka-meisan-koishiwarayaki':
      vessel(beige, [0, 45], [112, 45], [115, 50], [94, 93], [70, 120], [42, 131], [0, 131]);
      ring(brown, 48, 112, 6);
      ring(paint.tan, 113, 75, 4);
      ring(brown, 133, 39, 6);
      for (let row = 0; row < 2; row++) {
        around(
          23,
          (a) => oval(brown, radial(a, 108 - row * 12, 65 + row * 23), [4, 10, 5], 0.52, a),
          row / 2,
        );
      }
      break;
    case 'kagawa-meisan-sanuki-udon':
      vessel(white, [0, 46], [94, 46], [105, 56], [120, 98], [122, 120], [0, 120]);
      ring(navy, 49, 97, 7);
      ring(navy, 82, 112, 7);
      ring(navy, 119, 120, 6);
      oval(paint.sand, [0, 122, -9], [117, 12, 117]);
      for (let i = 0; i < 6; i++) ring(cream, 128 + i * 2, 106 - i * 17, 8);
      around(9, (a, i) => box(leaf, radial(a, i % 2 ? 54 : 83, 142), [25, 9, 13], 3, 0.22, a + i));
      oval(paint.blush, [48, 142, 32], [33, 27, 11], -0.3);
      oval(white, [48, 141, 38], [28, 21, 9], -0.3);
      for (const s of sides)
        piping(paint.cloud, 4, [
          [s * 30, 144, -18],
          [s * 20, 160, -18],
          [s * 34, 181, -18],
        ]);
      break;
    case 'osaka-meisan-takoyaki':
      dome(paint.amber, brown);
      oval(paint.bark, [0, 100, -9], [102, 47, 102]);
      for (let i = -2; i <= 2; i++) {
        const z = i * 32;
        const dx = Math.sqrt(96 ** 2 - z ** 2);
        piping(
          cream,
          5,
          Array.from({ length: 13 }, (_, j) => {
            const x = dx * (j / 6 - 1);
            return [x, 100 + 47 * Math.sqrt(1 - (x * x + z * z) / 102 ** 2), z - 9];
          }),
        );
      }
      around(12, (a, i) => box(leaf, radial(a, i % 2 ? 71 : 42, i % 2 ? 135 : 144), [14, 6, 9], 2, i, a));
      break;
    case 'oita-meisan-oita-shiitake':
      dome(brown, beige, 136, 68);
      around(24, (a) => rod(paint.sand, radial(a, 102, 42), radial(a, 132, 45), 3, 1));
      around(5, (a) => {
        piping(beige, 4, [radial(a, 0, 120), radial(a + 0.09, 40, 117), radial(a, 72, 109)]);
        oval(beige, surface(a + 0.51, 0.54, 0, 136, 68), [7, 5, 5], 0, a);
      });
      break;
    default:
      return undefined;
  }
  return finish();
}
