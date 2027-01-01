import * as T from 'three';
import { createRng } from '../../src/core/rng';
import { CITY_ROAD_TILES as road } from '../../src/shared/cityRoadTiles';
import { townGroundGeometry, townWater } from './appleTownGround';
import { townMaps, type TownId } from './interior/towns';

export type NorthTown = Exclude<TownId, 'aomori'>;
// Rail and pier tiles are part of the source map, including towns whose real-world
// coast isn't drawn because the station occupies the north edge.
const background = (id: NorthTown) => townMaps[id].layers.find((l) => l.name === 'background')!.data!;
export const isCity = (id: NorthTown) => background(id).includes(182);
export const hasPort = (id: NorthTown) => background(id).includes(94);
const pavement = [164, 165, road.road, road.lineH, road.lineV];
const margin = 18;

function* groundTexture(id: NorthTown) {
  const map = townMaps[id];
  const { width, height } = map;
  const bg = map.layers.find((l) => l.name === 'background')!.data!;
  const decor = map.layers.find((l) => l.name === 'decor')!.data!;
  const city = isCity(id),
    snow = bg.includes(61),
    sand = bg.includes(64);
  const rng = createRng(id + '-town:paving');
  const unit = matchMedia('(pointer: coarse)').matches ? 28 : 44;
  const canvas = document.createElement('canvas');
  canvas.width = (width + 2 * margin) * unit;
  canvas.height = (height + 2 * margin) * unit;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(unit, unit);
  ctx.translate(margin, margin);
  const fill = (color: string, x: number, z: number, w: number, d: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, z, w, d);
  };
  const base = city
    ? '#a5afb3'
    : snow
      ? '#dceaf0'
      : sand
        ? '#eac889'
        : decor.includes(71)
          ? '#90c961'
          : decor.includes(72)
            ? '#94bc5e'
            : '#8cb94e';
  fill(base, -margin, -margin, width + 2 * margin, height + 2 * margin);
  // Broad patches of grass or wind-blown snow continue across tile edges.
  if (!city) {
    for (let i = 0; i < 450; i++) {
      const x = rng.next() * (width + 21) - 10,
        z = rng.next() * (height + 22) - 11;
      const light = ctx.createRadialGradient(x, z, 0, x, z, 1 + rng.next() * 3);
      light.addColorStop(
        0,
        snow
          ? rng.pick(['#ffffffbb', '#b0ced964'])
          : sand
            ? rng.pick(['#fff8cfaa', '#bd88504f', '#ffe5a46d'])
            : rng.pick(['#38863b6b', '#dddf635c', '#5fa33068']),
      );
      light.addColorStop(1, 'transparent');
      ctx.fillStyle = light;
      ctx.fillRect(x - 4, z - 4, 8, 8);
    }
  }
  const gid = (x: number, z: number) =>
    x >= 0 && x < width && z >= 0 ? bg[Math.min(z, height - 1) * width + x]! : 0;
  const cobbles = new Path2D();
  for (let z = 0; z < height + margin; z++)
    for (let x = 0; x < width; x++) {
      if (x === 0 && z % 4 === 0) yield;
      const tile = gid(x, z),
        prop = decor[z * width + x];
      if (tile === 5 || tile === 15 || tile === 168 || tile === 169) {
        cobbles.rect(x, z, 1.002, 1.002);
        continue;
      }
      if (!city) {
        if (tile === 63 && !sand) {
          const offset = Math.sin(0.62 * x) * 0.055;
          fill('#ebcd92', x, z - 0.55, 1.01, 1.55 + offset);
          fill('#fbdda1', x, z - 0.45, 1.01, 0.21 + offset);
        }
        if (tile === 14) {
          for (let i = 0; i < 4; i++) {
            const u = x + 0.23 + rng.next() * 0.56,
              v = z + 0.19 + rng.next() * 0.61;
            fill('#68913e', u - 0.055, v + 0.041, 0.11, 0.09);
            fill(i % 2 ? '#fff1b2' : '#ffb086', u - 0.043, v - 0.035, 0.092, 0.093);
          }
        }
        if (prop === 31 || (prop !== undefined && prop >= 74 && prop <= 87)) {
          fill(prop === 78 ? '#7eac83' : prop === 79 ? '#7e8e46' : '#a4894e', x, z, 1.01, 1.01);
          for (let n = 0; n < 3; n++) fill('#62432255', x, z + 0.15 + n * 0.333, 1, 0.08);
        }
        continue;
      }
      if (pavement.includes(tile)) {
        fill(rng.pick(['#606979', '#616b79', '#636c79']), x, z, 1.002, 1.002);
        for (const [u, v] of [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ] as const)
          if (!pavement.includes(gid(x + u, z + v)))
            fill('#dfded7', x + (u > 0 ? 0.95 : 0), z + (v > 0 ? 0.95 : 0), u ? 0.05 : 1, v ? 0.05 : 1);
        if (tile === road.lineH || tile === road.lineV) {
          const h = tile === road.lineH;
          // On a three-tile Sendai street, the dash sits inside the middle tile.
          const offset = id === 'miyagi' ? 0.456 : 0.956;
          fill(
            '#f4d396',
            x + (h ? 0.16 : offset),
            z + (h ? offset : 0.16),
            h ? 0.68 : 0.088,
            h ? 0.088 : 0.68,
          );
        }
        if (tile === 164 || tile === 165)
          for (let k = 0; k < 4; k++) {
            const h = tile === 164;
            fill(
              '#f9f3dc',
              x + (h ? 0.1 : 0.07 + k / 4),
              z + (h ? 0.07 + k / 4 : 0.1),
              h ? 0.8 : 0.135,
              h ? 0.135 : 0.8,
            );
          }
      } else if (tile === 182) {
        fill('#716460', x, z, 1, 1);
        for (let k = 0; k < 4; k++) fill('#4c4040', x + k * 0.25, z, 0.12, 1);
        for (const t of [0.22, 0.72]) fill('#c2bdb3', x, z + t, 1, 0.07);
      } else if (tile === 219) {
        fill('#85ad5c', x, z, 1.01, 1.01);
      } else if (tile === 181) {
        fill('#858997', x, z, 1.01, 1.01);
        fill('#f9f0d4', x + 0.05, z + 0.05, 0.05, 0.9);
      } else {
        for (let i = 0; i < 4; i++)
          fill(
            rng.pick(['#d2cdc0', '#cdc9c2', '#ddd9cd', '#d4d0c4']),
            x + (i % 2) * 0.5 + 0.012,
            z + (i >> 1) * 0.5 + 0.012,
            0.478,
            0.478,
          );
        if (tile === 167) {
          ctx.beginPath();
          ctx.arc(x + 0.5, z + 0.5, 0.22, 0, 2 * Math.PI);
          ctx.fillStyle = '#717780';
          ctx.fill();
          ctx.strokeStyle = '#a5a29c';
          ctx.lineWidth = 0.04;
          ctx.stroke();
          for (let i = -1; i <= 1; i++) fill('#4a545d', x - 0.012 + i * 0.082 + 0.5, z + 0.389, 0.034, 0.218);
        }
      }
    }
  ctx.save();
  ctx.strokeStyle = snow ? '#9aaab1' : '#82715c';
  ctx.lineWidth = 0.17;
  ctx.stroke(cobbles);
  ctx.clip(cobbles);
  fill('#af9380', 0, 0, width, height + margin);
  const tones = city
    ? ['#dfc8af', '#dec5a8', '#dfc6a2']
    : snow
      ? ['#c7b6a7', '#d5c4ae', '#c2b8ae']
      : ['#e8be8d', '#eccb9e', '#deb683', '#e7c8a1'];
  for (let row = 0; row < (height + margin) * 3; row++) {
    if (row % 8 === 0) yield;
    const z = row / 3;
    for (let x = -(row % 2) * 0.3; x < width; x += 0.63) {
      ctx.beginPath();
      ctx.roundRect(x + 0.013, z + 0.013, 0.609, 0.311, 0.04 + rng.next() * 0.034);
      ctx.fillStyle = rng.pick(tones);
      ctx.fill();
      fill('#fff3ce6b', x + 0.075, z + 0.018, 0.47, 0.025);
    }
  }
  ctx.restore();
  // Granite thresholds and door mats are part of the floor, not new collision tiles.
  bg.forEach((tile, i) => {
    if (tile !== 21) return;
    const x = i % width,
      z = Math.floor(i / width);
    fill('#7c6c61', x - 0.17, z + 0.7, 1.34, 0.5);
    fill('#dbc9a4', x - 0.15, z + 0.69, 1.3, 0.41);
  });
  const specks = city
    ? ['#f4edda4a', '#3b404324']
    : snow
      ? ['#96b6c94a', '#ffffffad']
      : sand
        ? ['#92593237', '#fff1c490']
        : ['#497e314f', '#e4e88683'];
  for (let i = 0; i < 15500; i++) {
    if (i % 512 === 0) yield;
    const x = rng.next() * width,
      z = rng.next() * height;
    const r = 0.018 + rng.next() * 0.059;
    ctx.beginPath();
    ctx.ellipse(x, z, r, r * 0.5, rng.next() - 0.5, 0, Math.PI * 2);
    ctx.fillStyle = rng.pick(specks);
    ctx.fill();
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

export function* northernGround(id: NorthTown) {
  const { width, height } = townMaps[id];
  // Every harbour uses the same two-row shoreline, beach and pair of piers.
  const coast = hasPort(id);
  const geometry = coast
    ? townGroundGeometry()
    : new T.PlaneGeometry(width + margin * 2, height + margin * 2)
        .rotateX(-Math.PI / 2)
        .translate((width - 1) / 2, 0, (height - 1) / 2);
  const material = new T.MeshLambertMaterial({ map: yield* groundTexture(id) });
  const ground = new T.Mesh(geometry, material);
  ground.receiveShadow = true;
  const river = coast ? townWater() : { group: new T.Group(), animate: () => {} };
  return { ground, material, river };
}
