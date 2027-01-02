import * as T from 'three';
import { addExtraWeapon } from './extraWeapons';
import { gearPalette as c, gearPart, type XYZ } from './gearShape';

function lathe(depth: number, ...profile: [number, number][]) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    16,
  ).scale(1, 1, depth);
}

// Studs and paint drops are only a few pixels wide on screen.
function stud(p: ReturnType<typeof gearPart>, color: number, at: XYZ, radii: XYZ, roll = 0, yaw = 0) {
  p.add(new T.SphereGeometry(1, 8, 5).scale(...radii), color, at, roll, yaw);
}

// Distribute raised details around the whole cuff, including the heel side.
function around(count: number, draw: (angle: number, i: number) => void) {
  for (let i = 0; i < count; i++) draw((i * 2 * Math.PI) / count, i);
}

export function legwear(id: string, side: number): T.Mesh | undefined {
  const leg = gearPart();
  function band(color: number, y: number, height: number, radius: number) {
    leg.add(new T.CylinderGeometry(radius, radius, height, 16).scale(1, 1, 1.16), color, [0, y, 0]);
  }
  function shorts(cloth: number, hem: number) {
    leg.add(lathe(1.2, [0, -56], [32, -56], [32, -7], [28, 13], [0, 15]), cloth, [0, 0, 0]);
    leg.add(lathe(1.16, [26, -60], [34, -60], [36, -57], [36, -42], [33, -39], [26, -39]), hem, [0, 0, 0]);
    // The shin colour extends from under the hem into the boot cuff.
    leg.add(lathe(1.1, [0, -90], [20, -88], [23, -81], [24, -53], [0, -53]), hem, [side * 2, 0, 0]);
  }
  switch (id) {
    case 'akita-meisan-magewappa':
      shorts(c.tan, c.sand);
      band(c.sand, -21, 8, 33.5);
      band(c.tan, -50, 6, 37);
      for (const y of [-20, -32, -44, -55]) {
        leg.box(c.brown, [side * (y < -39 ? 36 : 33), y, 0], [4, 5, 15], 2);
      }
      break;
    case 'chiba-meisan-rakkasei':
      shorts(c.sand, c.beige);
      around(10, (angle, i) => {
        stud(
          leg,
          c.tan,
          [35 * Math.sin(angle), i % 2 ? -47 : -53, 41 * Math.cos(angle)],
          [4, 4, 3],
          0,
          angle,
        );
      });
      for (const face of [-1, 1]) {
        stud(leg, c.tan, [-5 * side, -30, 37 * face], [10, 11, 4]);
        stud(leg, c.tan, [5 * side, -20, 37 * face], [9, 10, 4]);
        stud(leg, c.beige, [-6 * side, -31, 40 * face], [4, 4, 2]);
        stud(leg, c.beige, [6 * side, -20, 40 * face], [3, 3, 2]);
      }
      break;
    case 'kanagawa-meisan-yosegi-zaiku':
      shorts(c.tan, c.brown);
      around(12, (angle, i) => {
        leg.box(
          i % 2 ? c.sand : c.beige,
          [36 * Math.sin(angle), -50, 41 * Math.cos(angle)],
          [13, 13, 4],
          1,
          Math.PI / 4,
          angle,
        );
        leg.box(
          i % 2 ? c.brown : c.sand,
          [32 * Math.sin(angle), -28, 38 * Math.cos(angle)],
          [12, 12, 4],
          1,
          Math.PI / 4,
          angle,
        );
      });
      break;
    case 'nara-meisan-nara-zumi':
      shorts(c.night, c.ink);
      band(c.gold, -43, 5, 36.5);
      break;
    case 'okayama-meisan-okayama-denim':
      shorts(c.azure, c.sky);
      band(c.blue, -57, 4, 36.5);
      leg.box(c.blue, [0, -25, -37], [28, 22, 5], 2);
      for (const s of [-1, 1]) {
        leg.rod(c.orange, [s * 12, -24, -40], [0, -31, -40], 1.7);
      }
      for (const y of [-14, -24, -34, -45, -54]) {
        leg.rod(c.orange, [side * (y < -39 ? 36 : 32), y - 3, 0], [side * (y < -39 ? 36 : 32), y + 3, 0], 2);
      }
      break;
    case 'aomori-hiba-no-koshiate':
      shorts(c.brown, c.bark);
      around(10, (angle, i) => {
        leg.box(
          i % 2 ? c.sand : c.tan,
          [34 * Math.sin(angle), -32, 40 * Math.cos(angle)],
          [19, 43, 7],
          3,
          0,
          angle,
        );
        stud(leg, c.gold, [37 * Math.sin(angle), -44, 43 * Math.cos(angle)], [3, 3, 2], 0, angle);
      });
      band(c.brown, -24, 6, 39);
      break;
    default:
      return;
  }
  const mesh = leg.finish();
  mesh.geometry.rotateZ(side * 0.09);
  return mesh;
}

export function boots(id: string, side: number): { shin: T.Mesh; shoe: T.Mesh } | undefined {
  const shin = gearPart();
  const shoe = gearPart();
  const x = side * 11;
  function ring(color: number, y: number, height: number) {
    shin.add(new T.CylinderGeometry(35, 35, height, 16).scale(1, 1, 1.1), color, [x, y, 0]);
  }
  function pair(base: number, top: number, sole: number, toe = base) {
    shin.add(lathe(1.11, [0, -73], [22, -73], [27, -67], [28, -60], [25, -28], [0, -28]), base, [x, 0, -2]);
    shin.add(lathe(1.1, [25, -46], [32, -46], [34, -43], [34, -20], [30, -13], [0, -13]), base, [x, 0, 0]);
    ring(top, -19, 9);
    // Keep the sole's two ground-contact rings in sync with the foot solver in outfit.ts.
    shoe.add(lathe(1.7, [0, 0], [27, 0], [30, 2], [30, 10], [29, 13], [0, 13]), sole, [x, -32, 19]);
    shoe.add(lathe(1.49, [0, 10], [30, 10], [30, 22], [27, 32], [20, 43], [0, 47]), base, [x, -32, 13]);
    shoe.add(new T.SphereGeometry(1, 16, 8, 0, 2 * Math.PI, 0, Math.PI / 2).scale(27, 24, 26), toe, [
      x,
      -22,
      44,
    ]);
  }
  function at(angle: number, y: number): XYZ {
    return [x + 34 * Math.sin(angle), y, 37 * Math.cos(angle)];
  }
  switch (id) {
    case 'iwate-meisan-nanbu-tekki':
      pair(c.slate, c.silver, c.ink, c.night);
      around(12, (angle, i) => stud(shin, c.night, at(angle, i % 2 ? -29 : -38), [5, 5, 4], 0, angle));
      for (const t of [-1, 0, 1]) stud(shoe, c.silver, [x + t * 14, -9, 64 - Math.abs(t) * 4], [3, 3, 3]);
      break;
    case 'tokyo-meisan-edo-kiriko':
      pair(c.azure, c.ice, c.blue);
      around(12, (angle) => {
        for (const s of [-1, 1])
          shin.rod(s === 1 ? c.ice : c.blue, at(angle, -24), at(angle + (s * Math.PI) / 6, -43), 2.5);
      });
      shoe.box(c.ice, [x, -10, 65], [14, 14, 5], 2, Math.PI / 4);
      break;
    case 'niigata-meisan-tsubame-sanjo':
      pair(c.silver, c.white, c.slate, c.cloud);
      ring(c.cloud, -41, 5);
      around(8, (angle) => stud(shin, c.white, at(angle, -32), [4, 4, 3], 0, angle));
      for (const z of [31, 43]) shoe.box(c.white, [x, z === 31 ? 3 : 0, z], [46, 7, 10], 3);
      break;
    case 'toyama-meisan-takaoka-doki':
      pair(c.amber, c.gold, c.brown);
      around(8, (angle) => {
        stud(shin, c.brown, at(angle, -34), [9, 9, 3], 0, angle);
        stud(shin, c.gold, at(angle, -34), [5, 5, 5], 0, angle);
      });
      stud(shoe, c.gold, [x, -12, 66], [9, 8, 3]);
      break;
    case 'nagano-meisan-kiso-shikki':
      pair(c.brick, c.gold, c.bark, c.red);
      ring(c.red, -41, 5);
      around(10, (angle, i) =>
        shin.rod(c.red, at(angle, i % 2 ? -28 : -37), at(angle + Math.PI / 5, i % 2 ? -37 : -28), 3),
      );
      for (const s of [-1, 1]) stud(shoe, c.gold, [x + s * 7, -10, 65], [8, 4, 3], s * 0.6);
      break;
    case 'shimane-meisan-shinjiko-shijimi':
      pair(c.night, c.lavender, c.ink, c.indigo);
      ring(c.indigo, -29, 5);
      ring(c.indigo, -40, 5);
      for (const t of [-2, -1, 0, 1, 2]) {
        shoe.rod(c.lavender, [x, -19, 70], [x + t * 9, -5 - Math.abs(t) * 2, 61 - Math.abs(t) * 2], 2);
      }
      break;
    case 'kagoshima-meisan-sakurajima-daikon':
      pair(c.white, c.leaf, c.cloud);
      for (const s of [-1, 1]) {
        stud(shin, c.green, [x + side * 33, -21, s * 8], [7, 16, 7], -side * 0.5);
        stud(shin, c.leaf, [x + side * 37, -22, s * 16], [6, 13, 6], -side * 0.9);
        stud(shoe, c.cloud, [x + s * 16, -14, 63], [4, 2, 2]);
      }
      break;
    case 'aomori-tsugaru-nuri-boots':
      pair(c.bark, c.red, c.ink);
      ring(c.gold, -43, 3);
      around(12, (angle, i) => {
        stud(shin, i % 3 ? c.red : c.gold, at(angle, -29 - ((i * 7) % 11)), [4 + (i % 4), 4, 3], i, angle);
      });
      for (const t of [-2, -1, 0, 1, 2]) {
        stud(shoe, t % 2 ? c.gold : c.red, [x + t * 9, t % 2 ? -7 : -14, 66 - t * t], [5, 3, 3], t);
      }
      break;
    default:
      return;
  }
  return { shin: shin.finish(), shoe: shoe.finish() };
}

export function weaponModel(id: string): T.Mesh | undefined {
  const part = gearPart();
  switch (id) {
    case 'common-renshu-no-bou':
      part.rod(c.tan, [0, -38, 0], [0, 100, 0], 8, 12);
      part.rod(c.tan, [0, 97, 0], [-13, 149, 0], 12, 7);
      part.rod(c.brown, [0, 100, 0], [26, 132, 0], 7, 3);
      part.oval(c.leaf, [23, 135, 0], [12, 28, 7], -0.65);
      for (const s of [-1, 1]) part.oval(c.red, [-13 + 8 * s, 148, 0], [17, 24, 21], -s * 0.25);
      part.rod(c.bark, [-13, 166, 0], [-20, 182, 0], 3);
      part.oval(c.lime, [-4, 178, 0], [16, 7, 5], 0.35);
      stud(part, c.paper, [-25, 156, 18], [4, 6, 2]);
      part.rod(c.brown, [0, -32, 0], [0, 31, 0], 10);
      for (const y of [-34, -25, 25, 34]) part.rod(c.tan, [0, y - 2, 0], [0, y + 2, 0], 11);
      break;
    case 'common-dou-no-ken':
      part.rod(c.bark, [0, -36, 0], [0, 32, 0], 9);
      part.oval(c.amber, [0, -36, 0], [13, 10, 13]);
      part.box(c.teal, [0, 32, 0], [72, 13, 17], 5);
      part.oval(c.gold, [0, 33, 0], [15, 14, 12]);
      for (const s of [-1, 1]) {
        part.rod(c.teal, [32 * s, 32, 0], [38 * s, 52, 0], 9, 5);
        part.add(new T.OctahedronGeometry().scale(10, 25, 5), c.aqua, [0, 67, s * 8]);
      }
      // The four broad faces meet at a raised central ridge and taper to a point.
      part.add(new T.CylinderGeometry(13, 19, 103, 4).scale(1, 1, 0.45), c.amber, [0, 89, 0]);
      part.add(new T.ConeGeometry(13, 27, 4).scale(1, 1, 0.45), c.amber, [0, 154, 0]);
      for (const s of [-1, 1]) {
        part.rod(c.apricot, [s * 18, 38, 0], [s * 13, 140, 0], 2.5, 2);
        part.rod(c.apricot, [s * 13, 140, 0], [0, 167, 0], 2, 0.3);
      }
      break;
    case 'aomori-maguro-zutsuki':
      part.rod(c.navy, [0, -39, 0], [0, 159, 0], 8);
      for (const y of [-36, 33, 84]) part.rod(c.gold, [0, y - 4, 0], [0, y + 4, 0], 10);
      part.oval(c.navy, [-4, 152, 0], [26, 48, 19]);
      part.oval(c.sky, [5, 153, 0], [23, 45, 19]);
      part.oval(c.ice, [12, 153, 0], [17, 42, 16]);
      part.rod(c.silver, [0, 191, 0], [0, 221, 0], 14, 0.5);
      part.rod(c.navy, [-23, 140, 0], [-43, 128, 0], 12, 1);
      for (const s of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          part.rod(c.gold, [-11, 123 + j * 8, s * 10], [-20 - j * 3, 117 + j * 8, s * 9], 5, 0.5);
        }
        part.rod(c.blue, [0, 117, 0], [s * 27, 94, 0], 10, 1);
        part.rod(c.blue, [3, 158, s * 15], [-11, 134, s * 27], 8, 1);
        part.oval(c.white, [2, 177, s * 15], [7, 7, 3]);
        part.oval(c.navy, [2, 179, s * 17], [4, 4, 2]);
      }
      break;
    default:
      if (!addExtraWeapon(part, id)) return;
  }
  return part.finish();
}

export function weapon(id: string): T.Mesh | undefined {
  const mesh = weaponModel(id);
  if (!mesh) return;
  // Place the grip in the palm, accounting for the shoulder's resting roll.
  // Hold the bow upright so the upper limb clears the forearm.
  const roll = id === 'common-mikazuki-no-yumi' ? 2.14 : 1.32;
  mesh.geometry.rotateZ(roll).rotateY(0.26);
  mesh.position.set(-1, -18, 3);
  return mesh;
}
