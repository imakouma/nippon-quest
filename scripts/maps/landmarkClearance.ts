import {
  CLIFF_TILE,
  PREFECTURE_BORDER_TILE,
  RIDGE_TILE,
  ROAD_TILE,
  STAIRS_TILE,
} from '../../src/core/world/ground';
import { projectedWorldY, terrainElevationFromObjects } from '../../src/core/world/terrainElevation';

interface MapObject {
  name: string;
  type: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  properties?: { name: string; value: unknown }[];
}
interface FieldMap {
  width: number;
  height: number;
  tilewidth: number;
  layers: { name: string; data?: number[]; objects?: MapObject[] }[];
}
export interface Footprint {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

// These tiles are standalone obstructions or paths rather than the repeating biome floor.
const terrainObstacles = new Set([
  160,
  162,
  CLIFF_TILE,
  PREFECTURE_BORDER_TILE,
  RIDGE_TILE,
  ROAD_TILE,
  STAIRS_TILE,
]);
const structureHeight: Record<string, number> = { takayuka: 40, yagura: 64, kuri: 24, dogu: 40, doki: 20 };
const harborDirections = [
  [0, 1],
  [-1, 0],
  [1, 0],
  [0, -1],
] as const;

export function overlaps(a: Footprint, b: Footprint): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function landmarkFootprint(
  object: Pick<MapObject, 'name' | 'x' | 'y'>,
  w: number,
  h: number,
): Footprint {
  return { name: object.name, x: object.x - w / 2, y: object.y - h, w, h };
}

export function landmarkObstacles(mapKey: string, map: FieldMap): Footprint[] {
  const layer = (name: string) => map.layers.find((entry) => entry.name === name);
  const t = map.tilewidth;
  const bg = layer('background')?.data ?? [];
  const elevation = terrainElevationFromObjects(map.width, map.height, t, layer('elevation')?.objects);
  const result: Footprint[] = [];
  for (const name of ['background', 'decor']) {
    (layer(name)?.data ?? []).forEach((id, i) => {
      if (!id || (name === 'background' && !terrainObstacles.has(id))) return;
      const x = (i % map.width) * t;
      const y = Math.floor(i / map.width) * t;
      const top = projectedWorldY(y, elevation.tiles[i]!);
      result.push({ name: `${name}:${id}`, x, y: top, w: t, h: t + y - top });
    });
  }
  for (const object of layer('objects')?.objects ?? []) {
    const property = (name: string) => object.properties?.find((p) => p.name === name)?.value;
    const x = Math.floor(object.x / t) * t;
    const y = Math.floor(object.y / t) * t;
    const name = object.name;
    const w = object.width || t;
    const h = object.height || t;
    result.push({ name, x, y, w, h });
    if (object.type === 'structure') {
      const artHeight = structureHeight[String(property('kind'))] ?? h;
      result.push({ name, x, y: y + h - artHeight, w, h: artHeight });
    } else if (object.type === 'transition') {
      const target = String(property('targetMap') ?? '');
      if (target.endsWith('-town')) {
        const tile = (y / t) * map.width + x / t;
        const bottom = projectedWorldY(y + t, elevation.tiles[tile]!);
        result.push({ name, x: x - t / 2, y: bottom - 2 * t, w: 2 * t, h: 2 * t });
      } else if (
        (target.endsWith('-enclave') && target !== mapKey) ||
        (mapKey.endsWith('-enclave') && target.endsWith('-field'))
      ) {
        let sea = { dx: 0, dy: 1, run: 0 };
        for (const [dx, dy] of harborDirections) {
          let run = 0;
          while (run < 4) {
            const xx = x / t + dx * (run + 1);
            const yy = y / t + dy * (run + 1);
            if (xx < 0 || xx >= map.width || yy < 0 || yy >= map.height || bg[yy * map.width + xx] !== 3)
              break;
            run++;
          }
          if (run > sea.run) sea = { dx: dx, dy: dy, run };
        }
        const step = Math.min(3, sea.run);
        if (step > 0) {
          for (let i = 1; i < step; i++) {
            result.push({ name, x: x + sea.dx * t * i, y: y + sea.dy * t * i, w: t, h: t });
          }
          result.push({ name, x: x + sea.dx * t * step - 8, y: y + sea.dy * t * step - 5, w: 32, h: 25 });
        }
        result.push({ name, x, y: y - 8, w: t, h: 24 });
      } else {
        const tile = (y / t) * map.width + x / t;
        const center = projectedWorldY(y + t, elevation.tiles[tile]!);
        result.push({ name, x, y: center - 8, w, h: 16 });
      }
    } else if (object.type === 'interPrefectureLink' && property('placeId') === 'shin-aomori-station') {
      result.push({ name, x: x - 16, y: y - 8, w: 48, h: 24 });
    } else if (object.type === 'interPrefectureLink' || object.type === 'regionGate') {
      result.push({ name, x: x - 8, y: y - 8, w: w + 16, h: h + 16 });
    } else if (['npc', 'guide', 'regionBoss', 'midboss', 'boss', 'lastboss'].includes(object.type)) {
      result.push({ name, x: x - 8, y: y - 16, w: 32, h: 40 });
    } else if (object.type === 'event') {
      result.push({ name, x: x - 4, y: y - 16, w: 24, h: 32 });
    }
  }
  return result;
}
