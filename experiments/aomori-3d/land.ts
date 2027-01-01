import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRng } from '../../src/core/rng';
import { STAIRS_TILE } from '../../src/core/world/ground';
import { cardinal, crops, paintGround, path, sand } from './groundTexture';
import { field } from './field';
import { TERRACE_HEIGHT } from './fieldModel';
import type { Scenery } from './scenery';

const cube = new T.BoxGeometry();
const leaf = new T.SphereGeometry(0.5, 6, 4);
const tuft = new T.ConeGeometry(0.5, 1, 3);
const seedling = new T.OctahedronGeometry(0.5);
const cobble = new RoundedBoxGeometry(1, 1, 1, 1, 0.19);
const seams = [
  [0xb25e31, 0xc5753f, 0xb66537],
  [0xe9a665, 0xe6974d, 0xf0b46e],
  [0xda8a52, 0xc97b42, 0xd98b46],
  [0x914d31, 0xa35d39, 0x8a4b34],
];

export function* buildGround(world: Scenery, occupied: ReadonlySet<number>, source = field) {
  const { id: regionId, background, fieldWidth, fieldHeight, height, tileAt, walkable } = source;
  const rng = createRng(regionId + ':blossoms');
  const soil = createRng(regionId + ':earth');
  const positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = [],
    grid: number[] = [];
  const put = world.put.bind(world);

  function sprouts(x: number, y: number, z: number, color: number, h: number) {
    for (const side of [-1, 0, 1]) {
      const tint = side === 1 && h < 0.23 ? 0xc4df49 : color;
      put(
        tuft,
        tint,
        x + side * 0.044,
        y + h * 0.37,
        z + side * 0.023,
        0.068,
        side ? h : h * 1.18,
        0.059,
        -side * 0.56,
        0.3,
      );
    }
  }
  const flowers: Record<string, number[]> = {
    hokkaido: [0xbd94ff, 0x9976ef, 0xfffbda, 0xffbc18],
    toyama: [0xff4260, 0xffe49b, 0xfd893d, 0xfaf2ec],
    nagano: [0xb1adff, 0xffeef4, 0x82bbff, 0xf6d754],
    ishikawa: [0xff4c64, 0xffb2c0, 0xfff6f3],
    niigata: [0x97adff, 0xe5edff, 0xbe91df],
    'niigata-enclave': [0xffd054, 0xffeff9, 0xf7947f],
    shizuoka: [0xfffbe3, 0xf4a1cd, 0x9fcfff],
    mie: [0xfafaf7, 0xf05b47, 0xfc99ae],
    shiga: [0xa497f0, 0x6b94ec, 0xfcfbea],
    kyoto: [0xf48c9a, 0xffcede, 0xfff7d8],
    hyogo: [0xd5acfd, 0xffedef, 0xff7183],
    osaka: [0xff868e, 0xffb4c5, 0xfff4e7],
    nara: [0xa189ef, 0xfff7ef, 0xfbafcc],
    wakayama: [0xffb83f, 0xfffaf1, 0xff8790],
    'hyogo-enclave': [0xffd94d, 0xfff2ca, 0xfc99ae, 0x9b85ea],
    tottori: [0xffeb82, 0xfffaf2, 0xf7b7cd],
    shimane: [0xd49dfe, 0x8671be, 0xf8e3fa],
    okayama: [0xff8c94, 0xffc4e4, 0xfffaf0],
    hiroshima: [0xd85943, 0xff8a4a, 0xffd671],
    yamaguchi: [0xf4dc68, 0xf9e8d0, 0xe68a53],
    tokushima: [0x847bee, 0xaad2ff, 0xffffff],
    kagawa: [0xfad354, 0xfee0ad, 0xfff6df],
    ehime: [0xff9d40, 0xffbd33, 0xfff9da],
    kochi: [0xee6946, 0xff96a8, 0xffc557],
    fukuoka: [0xfc8db6, 0xffbdbf, 0xffeeea],
    saga: [0xf597b7, 0xf5dd77, 0xffedda],
    nagasaki: [0x99b9fa, 0xb4a0ff, 0xf0c7ef],
    kumamoto: [0xf75950, 0xffd1cb, 0xfff2cf],
    oita: [0xe07bef, 0xb487e3, 0xfbedfc],
    miyazaki: [0xfe9825, 0xffdb42, 0xfff8cb],
    kagoshima: [0xeb4262, 0xff9da3, 0xfeefc3],
    okinawa: [0xfa4043, 0xff7820, 0xffda42],
    'okinawa-enclave': [0xfa4043, 0xff9b30, 0xffdb64],
    'kagoshima-enclave': [0xed5446, 0xfe8872, 0xffdf56],
  };
  const palette = flowers[regionId] ?? [0xfffbda, 0xffbc18, 0xff7350, 0xff93ac, 0xc498ff];
  function blossoms(x: number, y: number, z: number) {
    const tint = rng.pick(palette);
    for (let i = 0; i < 3; i++) {
      const a = x + rng.next() * 0.6 - 0.3,
        b = z + rng.next() * 0.5 - 0.25,
        h = 0.18 + rng.next() * 0.175;
      sprouts(a, y, b, 0x529829, h);
      for (let k = 0; k < 5; k++) {
        const angle = (k * 2 * Math.PI) / 5;
        put(
          leaf,
          tint,
          a + 0.064 * Math.cos(angle),
          y + h + 0.049 * Math.sin(angle),
          b - 0.04 * Math.sin(angle),
          0.117,
          0.09,
          0.09,
        );
      }
      put(leaf, 0xffaa16, a, y + h + 0.024, b + 0.028, 0.079, 0.083, 0.08);
    }
  }
  for (let i = 0; i < background.length; i++) {
    if (i % 256 === 0) yield;
    const id = background[i]!;
    if (id === 3) continue;
    const x = i % fieldWidth,
      z = Math.floor(i / fieldWidth),
      y = height(x, z);
    const corners = [
      [x - 0.5, z - 0.5],
      [x - 0.5, z + 0.5],
      [x + 0.5, z + 0.5],
      [x + 0.5, z - 0.5],
    ] as const;
    const index = positions.length / 3;
    const visible = walkable({ x, z });
    for (let k = 0; k < 4; k++) {
      const [u, v] = corners[k]!;
      positions.push(u, y, v);
      uvs.push((u + 0.5) / fieldWidth, 1 - (v + 0.5) / fieldHeight);
      if (visible) {
        const [a, b] = corners[(k + 1) % 4]!;
        grid.push(u, y + 0.036, v, a, y + 0.036, b);
      }
    }
    indices.push(index, index + 1, index + 2, index, index + 2, index + 3);
    if (id === STAIRS_TILE) {
      // Leave the centre of each terrace at the source height, with thin worn
      // capstones extending from the previous riser to the downhill lip.
      const slope = cardinal.find(([dx, dz]) => path(tileAt(x + dx, z + dz)) && height(x + dx, z + dz) < y);
      if (slope) {
        const [dx, dz] = slope;
        put(
          cobble,
          soil.pick([0xe8c28a, 0xf0ce93, 0xeac284]),
          x + dx * 0.16,
          y - 0.033,
          z + dz * 0.16,
          0.989,
          0.106,
          0.67,
          0,
          Math.atan2(dx, dz),
        );
      }
    }
    for (const [dx, dz] of cardinal) {
      const next = tileAt(x + dx, z + dz);
      const drop = y - (next === 3 ? -0.26 : height(x + dx, z + dz));
      if (drop <= 0) continue;
      const yaw = Math.atan2(dx, dz);
      const X = x + dx * 0.5,
        Z = z + dz * 0.5;
      if (next === 3 && y === 0) {
        put(
          cube,
          sand(id) ? 0xd4a671 : 0x78943b,
          X - dx * 0.06,
          -0.13,
          Z - dz * 0.06,
          1,
          0.258,
          0.12,
          0,
          yaw,
        );
        continue;
      }
      // The centre of each step stays at the source elevation. A half tread
      // extends onto the downhill neighbour, following both east/west ramps.
      const terraceStep = Math.abs(drop - TERRACE_HEIGHT) < 1e-6;
      if (path(id) && path(next) && (drop < 0.4 || terraceStep)) {
        put(cube, 0xbb8048, X - dx * 0.06, y - drop / 2 - 0.002, Z - dz * 0.06, 1, drop, 0.12, 0, yaw);
        for (let j = 0; j < 2; j++) {
          const h = (drop * (2 - j)) / 3;
          put(
            cobble,
            j === 0 ? soil.pick([0xf4d390, 0xffde9d]) : soil.pick([0xe7b878, 0xeec886]),
            X + dx * (0.09 + j * 0.17),
            y - drop + h / 2,
            Z + dz * (0.09 + j * 0.17),
            0.998,
            h,
            0.186,
            0,
            yaw,
          );
        }
        continue;
      }
      put(cube, 0x9d5030, X - dx * 0.075, y - drop / 2 - 0.002, Z - dz * 0.075, 1, drop, 0.15, 0, yaw);
      // Timber-coloured seams change thickness along a cut. Keep a backing
      // behind the face so there are no cracks at the turned camera angles.
      const face = (
        shape: T.BufferGeometry,
        color: number,
        along: number,
        depth: number,
        w: number,
        h: number,
        d: number,
        angle = 0,
      ) => {
        put(
          shape,
          color,
          X + dz * along + dx * 0.034,
          y - depth,
          Z - dx * along + dz * 0.034,
          w,
          h,
          d,
          angle,
          yaw,
        );
      };
      const turf = path(id) ? 0xd39a52 : soil.pick([0x74b832, 0x8dd043, 0x64ac30]);
      face(cobble, turf, 0, 0.077, 1.018, 0.151, 0.137);
      // Low terrain steps need only the turf cap, without the tall cliff decorations.
      if (drop <= 0.151) continue;
      let depth = 0.138;
      const count = Math.min(4, Math.ceil((drop - depth) / 0.36));
      for (let k = 0; k < count; k++) {
        const h = ((drop - depth) / (count - k)) * (k === count - 1 ? 1 : 0.78 + soil.next() * 0.44);
        face(cobble, soil.pick(seams[k]!), 0, depth + h / 2, 0.999, h + 0.021, 0.085);
        depth += h;
      }
      // Keep the exposed earth visible on shallow steps.
      if (drop < 0.3 || terraceStep) continue;
      for (let j = 0; j < Math.ceil(drop * 8); j++) {
        const size = 0.04 + soil.next() ** 2 * 0.14;
        face(
          leaf,
          soil.pick([0xffc985, 0xa25732, 0xffdaa0, 0x864429]),
          soil.next() * 0.88 - 0.44,
          0.16 + soil.next() * (drop - 0.18),
          size,
          size * 0.54,
          0.115,
          soil.next() - 0.5,
        );
      }
      if (!path(id)) {
        for (let j = -2; j <= 2; j++) {
          const h = 0.09 + soil.next() ** 2 * 0.21;
          face(leaf, soil.pick([turf, 0x80bc2c, 0x73ae37]), j * 0.194, h / 2, 0.27, h, 0.18);
        }
        if (soil.chance(0.49)) {
          const start = soil.next() * 0.62 - 0.31;
          const length = Math.min(soil.int(4, 10), Math.floor(drop * 10));
          for (let k = 0; k < length; k++) {
            const side = k % 2 ? 1 : -1;
            face(
              leaf,
              soil.pick([0x568725, 0x70a927, 0x95c336]),
              start + side * 0.054,
              0.103 + k * 0.083,
              0.154,
              0.225,
              0.175,
              side * 0.68,
            );
          }
        }
      }
    }
    if (occupied.has(i)) continue;
    if (crops(id)) {
      for (let row = -1; row <= 1; row++)
        for (let col = -1; col <= 1; col++) {
          const green = id === 155;
          const size = 0.12 + rng.next() * 0.13;
          const a = x + col / 3 + 0.046 * (row % 2) + rng.next() * 0.047 - 0.024;
          const b = z + row / 3 + rng.next() * 0.068 - 0.034;
          put(seedling, green ? 0x509a31 : 0xc79726, a - 0.031, y + size * 0.38, b, 0.079, size, 0.097, 0.61);
          put(
            seedling,
            green ? rng.pick([0x91c82e, 0xbadb32, 0x99c748]) : rng.pick([0xeeb834, 0xffde5e]),
            a + 0.042,
            y + size * 0.44,
            b,
            0.07,
            size * 1.22,
            0.086,
            -0.57,
          );
          if (rng.chance(0.56))
            put(tuft, green ? 0x6daf38 : 0xe9ba2a, a, y + size * 0.6, b - 0.031, 0.049, size * 1.42, 0.063);
        }
    } else if (path(id) && id !== STAIRS_TILE) {
      for (const [dx, dz] of cardinal) {
        if (path(tileAt(x + dx, z + dz)) || !rng.chance(0.52)) continue;
        const drift = rng.next() * 0.68 - 0.34;
        sprouts(
          x + dx * 0.465 + dz * drift,
          y,
          z + dz * 0.465 - dx * drift,
          0x75ae2e,
          0.12 + rng.next() * 0.078,
        );
      }
    } else if (id === 153 || id === 154) {
      sprouts(x - 0.13, y, z - 0.14, 0x5b943c, 0.42);
      sprouts(x + 0.18, y, z + 0.17, 0xa6bf3f, 0.25);
      if (regionId === 'shiga' && (x + z) % 3 === 0) {
        // Reeds in the wet bank tiles around Lake Biwa, clear of the walking line.
        for (let j = -1; j <= 1; j++) {
          const reed = 0.38 + 0.072 * (j + 1);
          put(cube, 0x78943b, x + j * 0.097, y + reed / 2, z - 0.24, 0.019, reed, 0.019);
          put(leaf, 0xb07839, x + j * 0.097, y + reed, z - 0.24, 0.059, 0.174, 0.06);
        }
      }
    } else if (visible && [1, 13, 14, 157, 160].includes(id)) {
      if (rng.chance(0.164)) blossoms(x, y, z);
      for (let j = 0; j < 2; j++)
        sprouts(
          x + rng.next() * 0.86 - 0.43,
          y,
          z + rng.next() * 0.86 - 0.43,
          rng.pick([0x65a32a, 0x7cbb30, 0xc0df41]),
          0.12 + rng.next() * 0.115,
        );
    }
  }
  const surface = new T.BufferGeometry();
  surface.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  surface.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  const grass = new T.Mesh(surface, new T.MeshLambertMaterial({ map: yield* paintGround(occupied, source) }));
  grass.receiveShadow = true;
  const guide = new T.LineSegments(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(grid, 3)),
    new T.LineBasicMaterial({ color: 0xfffee3, transparent: true, opacity: 0.71 }),
  );
  guide.visible = false;
  return { grass, guide };
}
