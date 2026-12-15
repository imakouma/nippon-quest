import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createRng } from '../../src/core/rng';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { viewTileAt, VIEW } from '../../src/rendering/overworld/overworldView';
import { background, fieldWidth, fieldHeight, height, tileAt, walkable } from './field';
import type { Scenery } from './scenery';

const cube = new T.BoxGeometry();
const leaf = new T.SphereGeometry(0.5, 6, 4);
const tuft = new T.ConeGeometry(0.5, 1, 3);
const seedling = new T.OctahedronGeometry(0.5);
const cobble = new RoundedBoxGeometry(1, 1, 1, 1, 0.15);
const cardinal = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
const path = (id: number) => id === ROAD_TILE || id === STAIRS_TILE;
const sand = (id: number) => id === 147 || id === 148;
const crops = (id: number) => id === 155 || id === 156;

function paintGround() {
  const canvas = document.createElement('canvas');
  const unit = 20;
  canvas.width = fieldWidth * unit;
  canvas.height = fieldHeight * unit;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng('aomori:turf');
  ctx.scale(unit, unit);
  ctx.translate(0.5, 0.5);
  ctx.fillStyle = '#9bd851';
  ctx.fillRect(-0.5, -0.5, fieldWidth, fieldHeight);

  const patches: Record<number, string> = {
    149: '#67b447',
    150: '#5eaa48',
    151: '#94b256',
    152: '#87aa55',
    153: '#6cc29c',
    154: '#89cf99',
    155: '#91ce50',
    156: '#d6c351',
    159: '#96ad67',
    161: '#cbbeaa',
    162: '#d6cbb8',
    301: '#a3b773',
  };
  for (let i = 0; i < background.length; i++) {
    const color = patches[background[i]!];
    if (!color) continue;
    ctx.fillStyle = color;
    ctx.fillRect((i % fieldWidth) - 0.5, Math.floor(i / fieldWidth) - 0.5, 1, 1);
  }
  for (let i = 0; i < background.length / 3; i++) {
    const x = rng.next() * fieldWidth,
      z = rng.next() * fieldHeight;
    if (tileAt(Math.round(x), Math.round(z)) === 3) continue;
    const r = 0.45 + rng.next() * 2.15;
    const gradient = ctx.createRadialGradient(x, z, 0, x, z, r);
    const color = rng.pick(['#248232', '#a0dc31', '#e7f568', '#5ebd41']);
    gradient.addColorStop(0, color + '99');
    gradient.addColorStop(1, color + '00');
    ctx.fillStyle = gradient;
    ctx.fillRect(x - r, z - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < background.length; i++) {
    const id = background[i]!;
    if (id === 3) continue;
    const x = i % fieldWidth,
      z = Math.floor(i / fieldWidth);
    const road = path(id);
    const beach = sand(id);
    if (road || beach) {
      // The same NESW mask as the main game's road atlas. Carry a joined side
      // to the edge of the tile, otherwise leave an uneven strip of grass.
      const mask = road
        ? (viewTileAt(background, fieldWidth, fieldHeight, i, true, true) - VIEW.GRASS_ROAD) & 15
        : 0;
      const borders = cardinal.map(([dx, dz], side) => {
        const other = tileAt(x + dx, z + dz);
        const joined = road ? mask & (1 << side) : sand(other) || other === 3;
        return joined ? 0.51 : 0.329 + rng.next() * 0.068;
      });
      const [n, e, s, w] = borders as [number, number, number, number];
      const color = beach ? '#f8dc9f' : '#e3ae64';
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(
        x - w,
        z - n,
        w + e,
        n + s,
        [w + n, n + e, e + s, s + w].map((sum) => (sum < 0.81 ? 0.14 : 0.008)),
      );
      ctx.fill();
      cardinal.forEach(([dx, dz], side) => {
        const edge = borders[side]!;
        const wet = beach && tileAt(x + dx, z + dz) === 3;
        if (edge > 0.5 && !wet) return;
        ctx.fillStyle = wet ? '#dcb37af0' : color;
        for (let j = -3; j <= 3; j++) {
          const along = j * 0.109;
          ctx.beginPath();
          ctx.arc(
            x + dx * edge + dz * along,
            z + dz * edge - dx * along,
            (wet ? 0.16 : 0.025) + rng.next() * 0.064,
            0,
            2 * Math.PI,
          );
          ctx.fill();
        }
      });
      // A few worn stones break up the dirt track.
      if (road && id !== STAIRS_TILE && rng.chance(0.21)) {
        const horizontal = (mask & 10) === 10;
        ctx.save();
        ctx.translate(x, z);
        ctx.rotate((horizontal ? 0 : Math.PI / 2) + rng.next() * 0.14 - 0.07);
        for (const step of [-0.215, 0.215]) {
          const length = 0.38 + rng.next() * 0.22;
          for (const [drop, fill] of [
            [0.047, '#c78e4e'],
            [0, rng.pick(['#f3cd8e', '#ecc281', '#ffe0a1'])],
          ] as const) {
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.roundRect(step - 0.171, drop - length / 2, 0.342, length, 0.072);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    }
    ctx.fillStyle = rng.pick(['#ffe85f0c', '#3470320d', '#ffffdc0e', '#387c4a08']);
    ctx.fillRect(x - 0.5, z - 0.5, 1, 1);
    for (let j = 0; j < 6; j++) {
      ctx.fillStyle =
        road || beach
          ? rng.pick(['#ffefbd99', '#bb7f4066', '#ffdd8988'])
          : rng.pick(['#448f3352', '#efff8c69', '#bcf07068']);
      const r = 0.028 + rng.next() ** 3 * 0.09;
      ctx.beginPath();
      ctx.ellipse(x + rng.next() - 0.5, z + rng.next() - 0.5, r, r * 0.6, rng.next() - 0.5, 0, 2 * Math.PI);
      ctx.fill();
    }
    if (crops(id)) {
      ctx.fillStyle = id === 155 ? '#6088332a' : '#9a74237f';
      for (let row = -1; row <= 1; row++) ctx.fillRect(x - 0.5, z + row / 3 - 0.055, 1, 0.094);
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}

export function buildGround(world: Scenery) {
  const rng = createRng('aomori:blossoms');
  const soil = createRng('aomori:earth');
  const positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = [],
    grid: number[] = [];
  const put = world.put.bind(world);

  function sprouts(x: number, y: number, z: number, color: number, h: number) {
    for (const side of [-1, 0, 1])
      put(tuft, color, x + side * 0.045, y + h * 0.36, z, 0.086, h, 0.076, -side * 0.54, 0.4);
  }
  function blossoms(x: number, y: number, z: number) {
    const tint = rng.pick([0xfffbda, 0xffbc18, 0xff7350, 0xff93ac, 0xc498ff]);
    for (let i = 0; i < 3; i++) {
      const a = x + rng.next() * 0.6 - 0.3,
        b = z + rng.next() * 0.5 - 0.25,
        h = 0.16 + rng.next() * 0.13;
      sprouts(a, y, b, 0x529829, h);
      for (let k = 0; k < 5; k++) {
        const angle = (k * 2 * Math.PI) / 5;
        put(
          leaf,
          tint,
          a + 0.055 * Math.cos(angle),
          y + h + 0.04 * Math.sin(angle),
          b - 0.04 * Math.sin(angle),
          0.102,
          0.09,
          0.09,
        );
      }
      put(leaf, 0xffaa16, a, y + h + 0.024, b + 0.028, 0.079, 0.083, 0.08);
    }
  }
  for (let i = 0; i < background.length; i++) {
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
      if (path(id) && path(next) && drop < 0.4) {
        put(cube, 0xbb8048, X - dx * 0.06, y - drop / 2 - 0.002, Z - dz * 0.06, 1, drop, 0.12, 0, yaw);
        for (let j = 0; j < 2; j++) {
          const h = (drop * (2 - j)) / 3;
          put(
            cobble,
            j === 0 ? 0xf6d695 : 0xe8bc7c,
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
      const bands = [0xc07540, 0xe49b58, 0xc67c48, 0x9c5c38];
      const turf = path(id) ? 0xd39a52 : soil.pick([0x74b832, 0x8dd043, 0x64ac30]);
      put(cobble, turf, X, y - 0.077, Z, 1.012, 0.152, 0.12, 0, yaw);
      for (let k = 0; k < 4; k++) {
        const h = (drop - 0.13) / 4;
        put(cobble, bands[k]!, X, y - 0.13 - h * (k + 0.5), Z, 1, h + 0.015, 0.075, 0, yaw);
      }
      for (let j = 0; j < 9; j++) {
        const a = soil.next() - 0.5,
          size = 0.04 + soil.next() * 0.13;
        put(
          leaf,
          soil.pick([0xffca81, 0xa9653c, 0xffda97]),
          X + dz * a,
          y - 0.14 - soil.next() * (drop - 0.16),
          Z - dx * a,
          size,
          size * 0.51,
          0.092,
          0,
          yaw,
        );
      }
      if (!path(id) && soil.chance(0.57)) {
        for (let k = 0; k < Math.min(7, Math.floor(drop * 10)); k++) {
          const a = 0.23 + (k % 2) * 0.1;
          put(
            leaf,
            soil.pick([0x599128, 0x73ad25, 0x9aca3c]),
            X + dz * a + dx * 0.05,
            y - 0.1 - k * 0.085,
            Z - dx * a + dz * 0.05,
            0.14,
            0.18,
            0.1,
            ((k % 2) - 0.5) * 1.3,
            yaw,
          );
        }
      }
    }
    if (crops(id)) {
      for (let row = -1; row <= 1; row++)
        for (let col = -1; col <= 1; col++) {
          const color =
            id === 155 ? rng.pick([0x70ad36, 0x75b437, 0x9fc83b]) : rng.pick([0xd99d1c, 0xeeb834, 0xffde5e]);
          const size = 0.076 + rng.next() * 0.096;
          const a = x + col / 3 + 0.049 * (row % 2);
          const b = z + row / 3 + 0.027 * ((col + row) % 2);
          for (const side of [-1, 1])
            put(seedling, color, a + side * 0.039, y + size * 0.38, b, 0.066, size, 0.093, -side * 0.71);
        }
    } else if (id === 153 || id === 154) {
      sprouts(x - 0.13, y, z - 0.14, 0x5b943c, 0.42);
      sprouts(x + 0.18, y, z + 0.17, 0xa6bf3f, 0.25);
    } else if (visible && [1, 13, 14, 157, 160].includes(id)) {
      if (rng.chance(0.105)) blossoms(x, y, z);
      for (let j = 0; j < 2; j++)
        sprouts(
          x + rng.next() * 0.86 - 0.43,
          y,
          z + rng.next() * 0.86 - 0.43,
          rng.pick([0x65a32a, 0x7cbb30, 0xc0df41]),
          0.11 + rng.next() * 0.098,
        );
    }
  }
  const surface = new T.BufferGeometry();
  surface.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  surface.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  const grass = new T.Mesh(surface, new T.MeshLambertMaterial({ map: paintGround() }));
  grass.receiveShadow = true;
  const guide = new T.LineSegments(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(grid, 3)),
    new T.LineBasicMaterial({ color: 0xfffee3, transparent: true, opacity: 0.71 }),
  );
  guide.visible = false;
  return { grass, guide };
}
