import * as T from 'three';
import { createRng } from '../../src/core/rng';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import { viewTileAt, VIEW } from '../../src/rendering/overworld/overworldView';
import { field } from './field';

export const cardinal = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;
export const path = (id: number) => id === ROAD_TILE || id === STAIRS_TILE;
export const sand = (id: number) => id === 147 || id === 148;
export const crops = (id: number) => id === 155 || id === 156;

const patches: Record<number, string> = {
  12: '#82955c',
  149: '#63ae40',
  150: '#53a53d',
  151: '#8db050',
  152: '#839f4a',
  153: '#56b797',
  154: '#78c58e',
  155: '#86c249',
  156: '#d5c347',
  158: '#98cb51',
  159: '#8cb053',
  161: '#cbbeaa',
  162: '#d6cbb8',
  301: '#99b75c',
};

// Interpolate biome colours across the whole field. Only a road, furrow or ledge
// should have a hard boundary, never the underlying one-metre squares.
function meadow(ctx: CanvasRenderingContext2D, source: typeof field) {
  const { id: regionId, background, fieldWidth, fieldHeight } = source;
  const tint = document.createElement('canvas');
  tint.width = fieldWidth;
  tint.height = fieldHeight;
  const pen = tint.getContext('2d')!;
  const grass = {
    hokkaido: '#8ed774',
    aomori: '#9cdb4e',
    iwate: '#8bcd59',
    akita: '#a8d453',
    miyagi: '#89d66b',
    yamagata: '#abd850',
    fukushima: '#96d85e',
    ibaraki: '#9ad863',
    tochigi: '#8dcc64',
    gunma: '#93c665',
    saitama: '#a7d65d',
    chiba: '#a5d759',
    tokyo: '#8cd16b',
    kanagawa: '#8cd660',
    'tokyo-enclave': '#74cf72',
    niigata: '#9bd661',
    'niigata-enclave': '#87d272',
    toyama: '#85cb72',
    ishikawa: '#85ce65',
    fukui: '#98d756',
    nagano: '#84c979',
    yamanashi: '#9ad36a',
    shizuoka: '#8dd347',
    aichi: '#a4d662',
    gifu: '#82cd68',
    mie: '#90d559',
    shiga: '#86d16a',
    kyoto: '#8fc757',
    hyogo: '#93d465',
    osaka: '#a0d465',
    nara: '#a1d75a',
    wakayama: '#7ccd5c',
    'hyogo-enclave': '#8bd972',
    tottori: '#a7d74f',
    shimane: '#7cc958',
    okayama: '#91d65a',
    hiroshima: '#96d757',
    yamaguchi: '#91d859',
    'shimane-enclave': '#72cd77',
    tokushima: '#8ecc52',
    kagawa: '#a2d35b',
    ehime: '#95d84f',
    kochi: '#6fca60',
    fukuoka: '#98d751',
    saga: '#a2d558',
    nagasaki: '#88d45e',
    kumamoto: '#8fd15b',
    oita: '#8bd460',
    miyazaki: '#8cda54',
    kagoshima: '#90d852',
    okinawa: '#78de73',
    'nagasaki-enclave': '#88db77',
    'kumamoto-enclave': '#91d553',
    'kagoshima-enclave': '#79d974',
    'okinawa-enclave': '#77df86',
  }[regionId];
  for (let i = 0; i < background.length; i++) {
    pen.fillStyle = patches[background[i]!] ?? grass;
    pen.fillRect(i % fieldWidth, Math.floor(i / fieldWidth), 1, 1);
  }
  ctx.drawImage(tint, -0.5, -0.5, fieldWidth, fieldHeight);
}

// Use the centreline of the whole road, even on the two- and three-tile lanes.
// A junction has no short axis, so the tracks give way to open dirt there.
function track(x: number, z: number, tileAt: typeof field.tileAt) {
  for (const [dx, dz] of [
    [0, 1],
    [1, 0],
  ] as const) {
    if (path(tileAt(x - dx, z - dz))) continue;
    let width = 1;
    while (width < 4 && path(tileAt(x + dx * width, z + dz * width))) width++;
    if (width > 3 || !path(tileAt(x + dz, z + dx)) || !path(tileAt(x - dz, z - dx))) continue;
    return { x: x + (dx * (width - 1)) / 2, z: z + (dz * (width - 1)) / 2, width, vertical: !!dx };
  }
}

export function paintGround(
  occupied: ReadonlySet<number>,
  source = field,
  paths: { x: number; z: number }[][] = [],
) {
  const {
    id: regionId,
    background,
    fieldWidth,
    fieldHeight,
    height,
    tileAt,
    treeAt,
    structureTiles,
  } = source;
  const canvas = document.createElement('canvas');
  // The widest island chart spans 746 tiles. Keep the canvas within a 4096px texture on phones.
  const unit = Math.min(
    matchMedia('(pointer: coarse)').matches ? 24 : 32,
    Math.floor(4096 / Math.max(fieldWidth, fieldHeight)),
  );
  canvas.width = fieldWidth * unit;
  canvas.height = fieldHeight * unit;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng(regionId + ':turf');
  ctx.scale(unit, unit);
  ctx.translate(0.5, 0.5);
  meadow(ctx, source);

  // Reuse soft brushes for sunlight, low foliage and contact shadows. Bake
  // them once into the map instead of adding translucent meshes to every frame.
  const brushes = new Map<string, HTMLCanvasElement>();
  function shade(x: number, z: number, w: number, d: number, color: string) {
    let brush = brushes.get(color);
    if (!brush) {
      brush = document.createElement('canvas');
      brush.width = brush.height = 64;
      const pen = brush.getContext('2d')!;
      const gradient = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, color.slice(0, 7) + '00');
      pen.fillStyle = gradient;
      pen.fillRect(0, 0, 64, 64);
      brushes.set(color, brush);
    }
    ctx.drawImage(brush, x - w, z - d, w * 2, d * 2);
  }
  function fleck(x: number, z: number, size: number, color: string) {
    ctx.beginPath();
    ctx.fillStyle = color;
    ctx.ellipse(x, z, size, size * 0.62, rng.next() - 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < background.length; i++) {
    const id = background[i]!;
    if (id === 3 || id === 161 || id === 162) continue;
    const x = i % fieldWidth,
      z = Math.floor(i / fieldWidth);
    if (rng.chance(0.58)) {
      const r = 0.36 + rng.next() * 1.9;
      shade(
        x + rng.next() - 0.5,
        z + rng.next() - 0.5,
        r,
        0.92 * r,
        rng.pick(['#2583438a', '#74ca3e88', '#e1f45580', '#33993290']),
      );
    }
  }
  for (let i = 0; i < background.length; i++) {
    const id = background[i]!;
    if (id === 3) continue;
    const x = i % fieldWidth,
      z = Math.floor(i / fieldWidth);
    if (crops(id)) {
      const green = id === 155;
      const furrow = ctx.createLinearGradient(x, z - 0.5, x, z + 0.5);
      for (let j = 0; j < 3; j++) {
        furrow.addColorStop(j / 3, green ? '#406d2f77' : '#91612890');
        furrow.addColorStop((j + 0.16) / 3, green ? '#638f4536' : '#86652e5e');
        furrow.addColorStop((j + 0.44) / 3, green ? '#cfed5a69' : '#fff58478');
        furrow.addColorStop((j + 0.82) / 3, green ? '#57883462' : '#a67b317e');
      }
      ctx.fillStyle = furrow;
      ctx.fillRect(x - 0.5, z - 0.5, 1, 1);
      for (const [dx, dz] of cardinal) {
        if (crops(tileAt(x + dx, z + dz))) continue;
        shade(x + dx * 0.47, z + dz * 0.47, dx ? 0.21 : 0.86, dz ? 0.21 : 0.86, '#6670257c');
      }
    }
    const road = path(id);
    if (road || sand(id)) {
      const mask = road
        ? (viewTileAt(background, fieldWidth, fieldHeight, i, true, true) - VIEW.GRASS_ROAD) & 15
        : 0;
      const borders = cardinal.map(([dx, dz], side) => {
        const other = tileAt(x + dx, z + dz);
        const joined = road ? mask & (1 << side) : sand(other) || other === 3;
        return joined ? 0.505 : 0.32 + rng.next() * 0.054;
      });
      const [n, e, s, w] = borders as [number, number, number, number];
      const color = road
        ? '#edb569'
        : regionId.startsWith('okinawa')
          ? '#fff0ca'
          : regionId === 'tottori'
            ? '#f5ce84'
            : '#f8db9c';
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(
        x - w,
        z - n,
        w + e,
        n + s,
        [w + n, n + e, e + s, s + w].map((sum) => (sum < 0.8 ? 0.17 : 0.01)),
      );
      ctx.fill();
      cardinal.forEach(([dx, dz], side) => {
        const edge = borders[side]!;
        const wet = !road && tileAt(x + dx, z + dz) === 3;
        if (edge > 0.5 && !wet) return;
        for (let j = -5; j <= 5; j++) {
          const along = j * 0.087;
          const outer = edge + rng.next() * 0.04;
          const px = x + dx * outer + dz * along,
            pz = z + dz * outer - dx * along;
          const r = 0.052 + rng.next() * 0.096;
          fleck(px, pz, wet ? 0.24 : r, wet ? '#e0af72' : road ? '#ce934dcc' : '#edd091');
          fleck(px - dx * 0.052, pz - dz * 0.052, r, color);
          if (!wet && rng.chance(0.53))
            fleck(px + dx * 0.12, pz + dz * 0.12, r * 0.48, road ? '#f5c984' : '#f6ddab');
        }
      });
      shade(
        x + rng.next() - 0.5,
        z + rng.next() - 0.5,
        0.87,
        0.68,
        rng.pick(['#ce834935', '#f89e5438', '#fff19558']),
      );
    }
  }

  // Travertine worn smooth across the path. Separate the dust shadow, chipped
  // rim and warm top so the stepping stones read at walking distance.
  for (let i = 0; i < background.length; i++) {
    if (background[i] !== ROAD_TILE) continue;
    const lane = track(i % fieldWidth, Math.floor(i / fieldWidth), tileAt);
    if (!lane) continue;
    const { x, z, width, vertical } = lane;
    ctx.save();
    ctx.translate(x, z);
    if (vertical) ctx.rotate(Math.PI / 2);
    const drift = 0.09 * Math.sin((vertical ? z : x) * 1.4);
    if (width > 1) {
      for (const sign of [-1, 1]) {
        const rut = (width * 0.26 + drift * 0.35) * sign;
        shade(0, rut, 1.03, 0.19, '#b475343f');
        shade(0, rut - 0.096, 0.88, 0.12, '#ffda8d4f');
      }
    }
    const band = Math.sin(x * 0.63 + z * 0.54);
    if (band > -0.58 || rng.chance(0.16)) {
      for (const step of [-0.24, 0.24]) {
        if (rng.chance(0.09)) continue;
        const length = Math.min(width * 0.64, 0.95) * (0.7 + rng.next() * 0.32);
        const w = 0.32 + rng.next() * 0.09;
        ctx.save();
        ctx.translate(step, drift + rng.next() * 0.13 - 0.065);
        ctx.rotate(rng.next() * 0.19 - 0.095);
        for (const [drop, fill] of [
          [0.052, '#ae692fba'],
          [0.025, '#ffdf9b'],
          [0, rng.pick(['#f6c97f', '#ffdb94', '#f7cf8b', '#ffd38f'])],
        ] as const) {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.roundRect(
            -w / 2 + (vertical ? drop : 0),
            -length / 2 + (vertical ? 0 : drop),
            w,
            length,
            [0.085, 0.055, 0.1, 0.07],
          );
          ctx.fill();
        }
        fleck(-w * 0.35, -length * 0.32, 0.045, '#fff0ba');
        fleck(w * 0.44, length * 0.21, 0.04, '#dfaa69');
        ctx.restore();
      }
    }
    ctx.restore();
  }
  for (let i = 0; i < background.length; i++) {
    const id = background[i]!;
    if (id === 3) continue;
    const x = i % fieldWidth,
      z = Math.floor(i / fieldWidth);
    const dirt = path(id) || sand(id) || id === 161 || id === 162;
    const palette = dirt
      ? ['#ffecb79e', '#b36b394e', '#ffdb97be', '#ffe2a9cf']
      : ['#428b324a', '#ecff835a', '#c4ec5699', '#6bad375d'];
    for (let j = 0; j < (dirt ? 17 : 10); j++) {
      const a = x + rng.next() - 0.5,
        b = z + rng.next() - 0.5;
      const r = 0.021 + rng.next() ** 3 * 0.109;
      if (dirt && r > 0.074) fleck(a, b + 0.027, r, '#aa6e363d');
      fleck(a, b, r, rng.pick(palette));
    }
    if (occupied.has(i)) {
      shade(x, z, 0.99, 0.84, '#40351d9e');
    } else if (treeAt(x, z) && !structureTiles.has(i)) {
      shade(x + 0.05, z - 0.29, 1.08, 0.93, '#1b5e2876');
      shade(x, z - 0.31, 0.44, 0.32, '#2748209f');
    } else if (id === 159 || id === 151 || id === 152 || structureTiles.has(i)) {
      shade(x, z, 0.87, 0.83, '#314a229f');
    }
    for (const [dx, dz] of cardinal) {
      const other = tileAt(x + dx, z + dz);
      if (other === 3 && !dirt) shade(x + dx * 0.5, z + dz * 0.5, 0.93, 0.93, '#1583508b');
      else if (height(x + dx, z + dz) > height(x, z) && !path(id))
        shade(x + dx * 0.5, z + dz * 0.5, dx ? 0.68 : 1.05, dz ? 0.68 : 1.05, '#253c1e90');
    }
  }
  if (paths.length) {
    ctx.beginPath();
    for (const line of paths) {
      ctx.moveTo(line[0]!.x, line[0]!.z);
      for (const p of line.slice(1)) ctx.lineTo(p.x, p.z);
    }
    ctx.lineJoin = ctx.lineCap = 'round';
    for (const [color, width] of [
      ['#b98650', 0.34],
      ['#ecc080', 0.28],
    ] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 2;
  return texture;
}
