// pnpm exec tsx scripts/terrain/fieldRelief.ts
import { readFileSync, writeFileSync } from 'node:fs';
import type fieldMap from '../../maps/aomori-field.json';
import type { BBox } from '../data/geo';
import { landmarkPlacementScale } from '../../src/core/world/landmarkFootprint';
import { loadDem } from './sources';
import { unproject, type Proj } from './raster';

type Panel = { bbox: BBox; proj: Proj };
type Terrain = { width: number; height: number; panels: Panel[] };
const terrain: Record<string, Terrain> = JSON.parse(readFileSync('scripts/data/terrain.json', 'utf8')).maps;
const maps = Object.entries(terrain).filter(([key]) => key.endsWith('-field') || key.endsWith('-enclave'));
const dem = await loadDem(maps.flatMap(([, m]) => m.panels.map((p) => p.bbox)));
const fields: Record<string, string[]> = {};
for (const [key, grid] of maps) {
  const area = key.split('-')[0]!;
  const map: typeof fieldMap = JSON.parse(readFileSync('maps/' + key + '.json', 'utf8'));
  const frames: Record<string, { frame: { w: number } }> = JSON.parse(
    readFileSync('assets/field-objects/' + area + '/landmarks.json', 'utf8'),
  ).frames;
  const { width: w, height: h, tilewidth: t } = map;
  if (grid.width !== w || grid.height !== h) throw Error(key + ' projection mismatch');
  // Inset maps arrange separate island projections side by side.
  const columns = Array.from(
    { length: w },
    (_, x) =>
      grid.panels
        .slice()
        .reverse()
        .find((p) => x >= p.proj.ox) ?? grid.panels[0]!,
  );
  const ground = map.layers.find((l) => l.name === 'background')!.data!;
  const fixed = new Set<number>();
  const steps = ground.map((tile, i) => {
    const x = i % w,
      z = Math.floor(i / w);
    // Leave the authored orchard and its three staircases intact.
    if (tile === 3 || (key === 'aomori-field' && x >= 56 && x <= 71 && z >= 65 && z <= 77)) {
      fixed.add(i);
      return 0;
    }
    const { proj } = columns[x]!;
    const samples = [];
    for (const u of [0.2, 0.5, 0.8])
      for (const v of [0.2, 0.5, 0.8]) {
        const m = dem(...unproject(proj, x + u, z + v));
        if (Number.isFinite(m)) samples.push(m);
      }
    if (!samples.length) return 0;
    return Math.min(35, Math.max(0, Math.round(samples.reduce((a, b) => a + b, 0) / samples.length / 55)));
  });
  if (!steps.some(Boolean)) throw Error('Missing elevation data: ' + key);
  const pads: number[][] = [];
  for (const layer of map.layers)
    for (const o of layer.objects ?? []) {
      const x = Math.floor(o.x / t),
        z = Math.floor(o.y / t);
      if (layer.name === 'real-world-landmarks') {
        const frame = frames[o.name]?.frame;
        if (!frame) continue;
        const radius = (frame.w * landmarkPlacementScale(o.properties)) / t / 2;
        const pad = [z * w + x];
        for (let a = Math.ceil(o.x / t - 0.5 - radius); a <= o.x / t - 0.5 + radius; a++)
          for (let b = z - 2; b <= z; b++) if (ground[b * w + a] !== 3) pad.push(b * w + a);
        pads.push(pad);
      } else if (o.type === 'structure') {
        const depth = Number(o.properties?.find((p) => p.name === 'h')?.value ?? 1);
        const pad = [];
        for (let a = x; a < x + (o.width ?? t) / t; a++)
          for (let b = z; b < z + depth; b++) pad.push(b * w + a);
        pads.push(pad);
      }
    }
  // Keep the coast and adjacent corners at water level.
  for (let i = 0; i < ground.length; i++)
    if (ground[i] === 3) {
      for (const d of [-w, 0, w])
        for (const k of [-1, 0, 1]) {
          const j = i + d + k;
          if (j >= 0 && j < steps.length && Math.abs((j % w) - (i % w)) <= 1) {
            fixed.add(j);
            steps[j] = 0;
          }
        }
    }
  // Average the land in each terrace, keeping some peak height. Coastlines
  // clip the square, and the existing pad constraints keep buildings level.
  for (let z = 0; z < h; z += 4) {
    for (let x = 0; x < w; x += 4) {
      const cells: number[] = [];
      for (let v = z; v < Math.min(z + 4, h); v++)
        for (let u = x; u < Math.min(x + 4, w); u++) {
          const i = v * w + u;
          if (!fixed.has(i)) cells.push(i);
        }
      if (!cells.length) continue;
      const samples = cells.map((i) => steps[i]!);
      const mean = samples.reduce((sum, y) => sum + y, 0) / samples.length;
      const height = Math.round(0.65 * mean + 0.35 * Math.max(...samples));
      for (const i of cells) steps[i] = height;
      pads.push(cells);
    }
  }
  // Lower steep edges instead of raising the sea or distorting the flat building sites.
  let changed = true;
  while (changed) {
    changed = false;
    for (const pad of pads) {
      const y = Math.min(...pad.map((i) => steps[i]!));
      for (const i of pad)
        if (steps[i]! > y) {
          steps[i] = y;
          changed = true;
        }
    }
    for (let i = 0; i < steps.length; i++) {
      const y = Math.min(
        steps[i]!,
        4 +
          Math.min(
            steps[i - w] ?? 0,
            steps[i + w] ?? 0,
            i % w ? steps[i - 1]! : 0,
            (i + 1) % w ? steps[i + 1]! : 0,
          ),
      );
      if (y < steps[i]!) {
        steps[i] = y;
        changed = true;
      }
    }
  }
  const rows = Array.from({ length: h }, (_, z) =>
    steps
      .slice(z * w, (z + 1) * w)
      .map((n) => n.toString(36))
      .join(''),
  );

  fields[key] = rows;
  console.log(key, Math.max(...steps));
}
writeFileSync(
  'experiments/aomori-3d/content/fieldRelief.json',
  JSON.stringify(
    {
      source: '国土地理院 標高タイル（DEM10B）を加工 https://maps.gsi.go.jp/development/ichiran.html',
      fields,
    },
    null,
    2,
  ) + '\n',
);
