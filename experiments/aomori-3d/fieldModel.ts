import { bridgeSpans, bridgeTile } from '../../src/core/world/walkBridges';
import { isWalkDungeon, type DungeonId } from '../../src/shared/walkDungeons';
import reliefData from './content/fieldRelief.json';
import iron from '../../content/items/common-tetsu.json';
import pineapple from '../../content/items/okinawa-okinawa-pineapple.json';
import dungeons from './content/dungeons.json';
import { isWalkTown, type TownId } from '../../src/shared/walkTowns';
import inspections from '../../content/field-landmark-inspections.json';
import { elevationAt, terrainElevationFromObjects } from '../../src/core/world/terrainElevation';
import { ROAD_TILE, STAIRS_TILE } from '../../src/core/world/ground';
import {
  landmarkBaseTiles,
  landmarkPlacementScale,
  nearestLandmarkApproach,
} from '../../src/core/world/landmarkFootprint';
import { shouldRenderTerrainProp, appleTreeFrame } from '../../src/rendering/overworld/terrainMeshGeometry';
import { mapBaseFromTiled } from '../../src/scenes/overworld/mapModels';
import labels from './content/ja.json';
import { areas, isInset, isRegion, mapKey, outdoorTarget, travelGroup, type RegionId } from './regions';

export const TERRACE_HEIGHT = 0.45;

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
export interface IslandTreasure extends Point {
  id: string;
  item: string;
  quantity: number;
}
interface Place {
  secret?: DungeonId;
  treasure?: IslandTreasure;
  town?: TownId;
  dungeon?: DungeonId;
  name: string;
  detail: string;
  travel?: { region: RegionId; spawn: string; labelKey?: string };
}

export function createField(id: RegionId, requestedSpawn?: string | null, spot?: string | null) {
  const { area, map, atlas } = areas[id];
  const frames: Record<string, { frame: { w: number; h: number } }> = atlas.frames;
  const { width: fieldWidth, height: fieldHeight, tilewidth: tileSize } = map;
  const layer = (name: string) => map.layers.find((l) => l.name === name)!;
  const background = layer('background').data!;
  const collision = layer('collision').data!.slice();
  const objects: MapObject[] = layer('objects').objects!;
  // Awaji and Amakusa only contain ordinary objects. Their atlas markers are on the main field.
  const landmarks: MapObject[] = layer('real-world-landmarks')?.objects ?? [];
  const elevation = terrainElevationFromObjects(
    fieldWidth,
    fieldHeight,
    tileSize,
    layer('elevation')?.objects,
  );
  const base = mapBaseFromTiled<MapObject>(mapKey(id), map)!;

  const index = (x: number, z: number) => z * fieldWidth + x;
  const inside = (x: number, z: number) => x >= 0 && x < fieldWidth && z >= 0 && z < fieldHeight;
  const tileAt = (x: number, z: number) => (inside(x, z) ? background[index(x, z)]! : 3);
  const level = (x: number, z: number) => elevationAt(elevation, x, z);
  // Keep the projected 2D collision map intact. Interpolate the extra rise for moving actors.
  const fields: Record<string, string[]> = reliefData.fields;
  const rows = fields[mapKey(id)]!;
  // Four DEM bands share one flat terrace. Neighbours differ by at most
  // four bands, so a single step can never exceed one riser.
  const rise = (x: number, z: number) => Math.round(Number.parseInt(rows[z]?.[x] ?? '0', 36) / 4) * TERRACE_HEIGHT;
  // Ease into the flat tops without changing horizontal movement or tile timing.
  const ease = (t: number) => t * t * (3 - 2 * t);
  function relief(x: number, z: number) {
    const a = Math.floor(x),
      b = Math.floor(z),
      u = ease(x - a),
      v = ease(z - b);
    if (!u && !v) return rise(a, b);
    const row = (j: number) => rise(a, j) * (1 - u) + rise(a + 1, j) * u;
    return row(b) * (1 - v) + row(b + 1) * v;
  }
  const height = (x: number, z: number) => level(x, z) * 0.35 + relief(x, z);
  function regionName({ x, z }: Point) {
    const partition = base.regions;
    const code = partition?.rows[z]?.charCodeAt(x);
    const id = code && partition?.ids[code - 97];
    return area.regions.find((r) => r.id === id)?.name ?? area.name;
  }

  // Orchard props are sparser than orchard tiles. Keep the same four varieties as the field renderer.
  function treeAt(x: number, z: number) {
    const id = tileAt(x, z);
    if ((id === 157 || id === 158) && shouldRenderTerrainProp(x, z, !!collision[index(x, z)]))
      return { kind: 'apple', variant: appleTreeFrame(x, z) } as const;
    if (id === 160) return { kind: 'sakura', variant: 0 } as const;
    if (id === 149 || id === 150) return { kind: 'forest', variant: id - 149 } as const;
  }

  const treasures: IslandTreasure[] = [];
  const places = new Map<number, Place>();
  const blocked = new Set<number>();
  // The field can paint an orchard underneath an opaque structure. Its roof must win in 3D too.
  const structureTiles = new Set<number>();
  const reserved = new Set<number>();
  const arrivals = new Set<string>();
  const gates = new Map<number, Place>();
  for (const o of objects) {
    const x = o.x / tileSize,
      z = o.y / tileSize;
    const i = index(x, z);
    reserved.add(i);
    const prop = (key: string) => o.properties?.find((p) => p.name === key)?.value;
    if (o.type === 'interPrefectureLink') {
      const region = prop('targetArea'),
        spawn = prop('targetSpawn'),
        labelKey = prop('labelKey');
      if (isRegion(region) && typeof spawn === 'string') {
        gates.set(i, {
          name: areas[region].area.name,
          detail: labels.crossing,
          travel: { region, spawn, labelKey: typeof labelKey === 'string' ? labelKey : undefined },
        });
        arrivals.add('from_' + String(prop('linkId')));
      }
    }
    if (o.type === 'transition') {
      if (isWalkDungeon(id) && prop('targetMap') === id + '-dungeon') {
        gates.set(i, { name: dungeons[id].name, detail: dungeons[id].hint, dungeon: id });
        arrivals.add('from_dungeon');
      }
      if (isWalkDungeon(id) && prop('targetMap') === id + '-secret') {
        gates.set(i, { name: area.secret.name, detail: labels.secretHint, secret: id });
        arrivals.add('from_secret');
      }
      const region = outdoorTarget(prop('targetMap'));
      const spawn = prop('targetSpawn');
      const label = prop('label');
      if (region && typeof spawn === 'string') {
        gates.set(i, {
          name: typeof label === 'string' ? label : areas[region].area.name,
          detail: labels.sailing,
          travel: { region, spawn },
        });
      }
    }
    if (
      o.type === 'spawn' &&
      ((isRegion(id + '-enclave') && o.name === 'from_' + id + '-enclave') ||
        (id.endsWith('-enclave') && (o.name === 'from_field' || /^ferry_(arrive|return)_\d+$/.test(o.name))))
    )
      arrivals.add(o.name);
    if (o.type === 'structure') {
      const rows = Number(o.properties?.find((p) => p.name === 'h')?.value ?? 1);
      for (let dz = 0; dz < rows; dz++)
        for (let dx = 0; dx < (o.width ?? tileSize) / tileSize; dx++)
          structureTiles.add(index(x + dx, z + dz));
    }
    if (o.type === 'chest' || o.type === 'specialty') blocked.add(i);
    if (isWalkTown(id) && o.name === 'from_town') arrivals.add(o.name);
    if (o.name === 'to_town')
      places.set(i, { name: area.town.name, detail: labels.entrance, town: isWalkTown(id) ? id : undefined });
    const motifId =
      o.properties?.find((p) => p.name === 'motifId')?.value ??
      area.events.find((e) => e.trigger.objectName === o.name)?.motifId;
    const motif = area.motifs.find((m) => m.id === motifId);
    if (isInset(id) && (o.type === 'chest' || (o.type === 'specialty' && motif))) {
      // These two maps use local flavour names. Match the inventory label shown by the game.
      const item =
        [iron, pineapple].find((entry) => entry.id === prop('itemId'))?.name ??
        motif?.name ??
        String(prop('itemName'));
      const treasure = { id: o.name, x, z, item, quantity: Number(prop('count') ?? 1) };
      treasures.push(treasure);
      places.set(i, { name: item, detail: motif?.blurb ?? '', treasure });
    } else if (motif) places.set(i, { name: motif.name, detail: motif.blurb });
  }

  // A building's anchor is its projected bottom centre, not the tile at the top left.
  const descriptions: Record<string, Place | { name: string; area: string } | undefined> = inspections;
  const approaches: { footprint: number[]; place: Place }[] = [];
  for (const o of landmarks) {
    const frame = frames[o.name]?.frame;
    if (!frame || o.visible === false) continue;
    const spans = bridgeSpans(o.name);
    if (spans.length) {
      for (const crossing of spans) {
        for (let step = -1; step <= 1; step++) {
          const { x, z } = bridgeTile(crossing, step);
          if (tileAt(x, z) === 3) collision[index(x, z)] = 0;
        }
        const info = descriptions[o.name];
        if (info)
          places.set(index(crossing[0], crossing[1]), {
            name: info.name,
            detail: 'detail' in info ? info.detail : info.area,
          });
      }
      continue;
    }
    const footprint = landmarkBaseTiles(
      o.x,
      o.y,
      frame.w * landmarkPlacementScale(o.properties),
      tileSize,
      elevation,
    );
    const info = descriptions[o.name];
    const place =
      info && 'detail' in info
        ? info
        : info && travelGroup(id) !== 'north'
          ? { name: info.name, detail: info.area }
          : undefined;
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
  function walkable({ x, z }: Point) {
    const i = index(x, z);
    return inside(x, z) && collision[i] === 0 && !blocked.has(i);
  }

  const arrivalPlaces = new Map<number, Place>();
  // Some original gates and ferry arrivals are diagonally beside each other.
  // Make only that exact spawn a second interaction point; walking stays cardinal.
  for (const [door, options] of [
    ['town', places],
    ['dungeon', gates],
    ['secret', gates],
  ] as const) {
    const arrival = objects.find((o) => o.type === 'spawn' && o.name === 'from_' + door);
    const entrance = objects.find((o) => o.name === 'to_' + door);
    if (
      !arrival ||
      !entrance ||
      Math.abs(arrival.x - entrance.x) !== tileSize ||
      Math.abs(arrival.y - entrance.y) !== tileSize
    )
      continue;
    const place = options.get(index(entrance.x / tileSize, entrance.y / tileSize));
    if (place?.[door]) arrivalPlaces.set(index(arrival.x / tileSize, arrival.y / tileSize), place);
  }
  if (isInset(id)) {
    for (const o of objects) {
      if (o.type !== 'transition') continue;
      const tag = o.name
        .replace('ferry_to_', 'ferry_return_')
        .replace('ferry_back_', 'ferry_arrive_')
        .replace('to_field', 'from_field');
      const spawn = objects.find((s) => s.type === 'spawn' && s.name === tag);
      if (spawn && Math.max(Math.abs(o.x - spawn.x), Math.abs(o.y - spawn.y)) <= tileSize) {
        const gate = gates.get(index(o.x / tileSize, o.y / tileSize));
        if (gate) arrivalPlaces.set(index(spawn.x / tileSize, spawn.y / tileSize), gate);
      }
    }
  }
  function nearbyPlace({ x, z }: Point) {
    const returned = gates.get(index(x, z)) ?? arrivalPlaces.get(index(x, z));
    if (returned) return returned;
    // Match the game's eight-neighbour interaction without allowing diagonal steps.
    // On Okinawa the only free cardinal neighbour of a chest is a boarding tile.
    const chest = treasures.find((t) => Math.max(Math.abs(t.x - x), Math.abs(t.z - z)) === 1);
    if (chest) return places.get(index(chest.x, chest.z));
    for (const options of [gates, places])
      for (const [dx, dz] of [
        [0, 0],
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ] as const) {
        if (!inside(x + dx, z + dz)) continue;
        const place = options.get(index(x + dx, z + dz));
        if (place) return place;
      }
  }

  const point = (name: string) => {
    const obj = objects.find((o) => o.type === 'spawn' && o.name === name);
    return obj && { x: obj.x / tileSize, z: obj.y / tileSize };
  };
  const arrival = requestedSpawn && arrivals.has(requestedSpawn) ? point(requestedSpawn) : undefined;
  function approach(t: IslandTreasure) {
    const { x, z } = t;
    return [
      { x: x - 1, z },
      { x: x + 1, z },
      { x, z: z + 1 },
      { x, z: z - 1 },
      { x: x - 1, z: z + 1 },
      { x: x + 1, z: z + 1 },
      { x: x - 1, z: z - 1 },
      { x: x + 1, z: z - 1 },
    ].find((p) => walkable(p) && nearbyPlace(p)?.treasure === t);
  }
  const preview =
    spot && treasures.find((t) => (spot === 'treasure' ? t.id.startsWith('chest_') : t.id === spot));
  const start = (preview && approach(preview)) || (arrival && walkable(arrival) ? arrival : point('spawn')!);
  return {
    id,
    area,
    frames,
    fieldWidth,
    fieldHeight,
    tileSize,
    background,
    objects,
    landmarks,
    elevation,
    base,
    start,
    tileAt,
    level,
    relief,
    height,
    regionName,
    treeAt,
    structureTiles,
    walkable,
    nearbyPlace,
    treasures,
    approach,
  };
}
