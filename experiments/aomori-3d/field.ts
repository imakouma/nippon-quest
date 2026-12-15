import map from '../../maps/aomori-field.json';
import atlas from '../../assets/field-objects/aomori/landmarks.json';
import inspections from '../../content/field-landmark-inspections.json';
import area from '../../content/prefectures/aomori.json';
import { elevationAt, terrainElevationFromObjects } from '../../src/core/world/terrainElevation';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import {
  landmarkBaseTiles,
  landmarkPlacementScale,
  nearestLandmarkApproach,
} from '../../src/core/world/landmarkFootprint';
import { shouldRenderTerrainProp, appleTreeFrame } from '../../src/rendering/overworld/terrainMeshGeometry';
import { INITIAL_FIELD_MAP } from '../../src/core/state/newGame';
import { mapBaseFromTiled } from '../../src/scenes/overworld/mapModels';
import labels from './content/ja.json';

export type Point = { x: number; z: number };
interface MapObject {
  name: string;
  type: string;
  x: number;
  y: number;
  visible?: boolean;
  width?: number;
  height?: number;
  properties?: { name: string; value: unknown }[];
}
export const { width: fieldWidth, height: fieldHeight, tilewidth: tileSize } = map;
const layer = (name: string) => map.layers.find((l) => l.name === name)!;
export const background = layer('background').data!;
const collision = layer('collision').data!;
export const objects: MapObject[] = layer('objects').objects!;
export const landmarks: MapObject[] = layer('real-world-landmarks').objects!;
export const elevation = terrainElevationFromObjects(
  fieldWidth,
  fieldHeight,
  tileSize,
  layer('elevation').objects,
);
export const base = mapBaseFromTiled<MapObject>(INITIAL_FIELD_MAP, map)!;
const spawn = objects.find((o) => o.type === 'spawn' && o.name === 'spawn')!;
export const start: Point = { x: spawn.x / tileSize, z: spawn.y / tileSize };
const index = (x: number, z: number) => z * fieldWidth + x;
const inside = (x: number, z: number) => x >= 0 && x < fieldWidth && z >= 0 && z < fieldHeight;
export const tileAt = (x: number, z: number) => (inside(x, z) ? background[index(x, z)]! : 3);
export const level = (x: number, z: number) => elevationAt(elevation, x, z);
export const height = (x: number, z: number) => level(x, z) * 0.35;
export function regionName({ x, z }: Point) {
  const partition = base.regions;
  const code = partition?.rows[z]?.charCodeAt(x);
  const id = code && partition?.ids[code - 97];
  return area.regions.find((r) => r.id === id)?.name ?? area.name;
}

// Orchard props are sparser than orchard tiles. Keep the same four varieties as the field renderer.
export function treeAt(x: number, z: number) {
  const id = tileAt(x, z);
  if (id === 157 && shouldRenderTerrainProp(x, z, !!collision[index(x, z)]))
    return { kind: 'apple', variant: appleTreeFrame(x, z) } as const;
  if (id === 160) return { kind: 'sakura', variant: 0 } as const;
  if (id === 149 || id === 150) return { kind: 'forest', variant: id - 149 } as const;
}

interface Place {
  name: string;
  detail: string;
}
const places = new Map<number, Place>();
const blocked = new Set<number>();
// The field can paint an orchard underneath an opaque structure. Its roof must win in 3D too.
export const structureTiles = new Set<number>();
const reserved = new Set<number>();
for (const o of objects) {
  const x = o.x / tileSize,
    z = o.y / tileSize;
  const i = index(x, z);
  reserved.add(i);
  if (o.type === 'structure') {
    const rows = Number(o.properties?.find((p) => p.name === 'h')?.value ?? 1);
    for (let dz = 0; dz < rows; dz++)
      for (let dx = 0; dx < (o.width ?? tileSize) / tileSize; dx++) structureTiles.add(index(x + dx, z + dz));
  }
  if (o.type === 'chest' || o.type === 'specialty') blocked.add(i);
  if (o.name === 'to_town') places.set(i, { name: area.town.name, detail: labels.entrance });
  const motifId =
    o.properties?.find((p) => p.name === 'motifId')?.value ??
    area.events.find((e) => e.trigger.objectName === o.name)?.motifId;
  const motif = area.motifs.find((m) => m.id === motifId);
  if (motif) places.set(i, { name: motif.name, detail: motif.blurb });
}

// A building's anchor is its projected bottom centre, not the tile at the top left.
const descriptions: Record<string, Place | { name: string; area: string } | undefined> = inspections;
const approaches: { footprint: number[]; place: Place }[] = [];
for (const o of landmarks) {
  const frame = atlas.frames[o.name as keyof typeof atlas.frames];
  if (!frame || o.visible === false) continue;
  const footprint = landmarkBaseTiles(
    o.x,
    o.y,
    frame.sourceSize.w * landmarkPlacementScale(o.properties),
    tileSize,
    elevation,
  );
  const info = descriptions[o.name];
  const place = info && 'detail' in info ? info : undefined;
  for (const i of footprint) {
    if (background[i] === ROAD_TILE || background[i] === STAIRS_TILE) continue;
    blocked.add(i);
    if (place && !places.has(i)) places.set(i, place);
  }
  if (place) approaches.push({ footprint, place });
}
for (const { footprint, place } of approaches) {
  const approach = nearestLandmarkApproach(
    footprint,
    fieldWidth,
    fieldHeight,
    (i) => !reserved.has(i) && !blocked.has(i) && !places.has(i) && !collision[i],
  );
  if (approach && approach.distance > 1) places.set(approach.tile, place);
}
export function walkable({ x, z }: Point) {
  const i = index(x, z);
  return inside(x, z) && collision[i] === 0 && !blocked.has(i);
}

export function nearbyPlace({ x, z }: Point) {
  for (const [dx, dz] of [
    [0, 0],
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const) {
    if (!inside(x + dx, z + dz)) continue;
    const place = places.get(index(x + dx, z + dz));
    if (place) return place;
  }
}
