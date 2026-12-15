import type Phaser from 'phaser';
import type { ContentIndex } from '../../core/content/loader';
import type { Area } from '../../core/content/schemas';
import { developerVisitQuarantined } from '../../core/progression/developerTravel';
import { areaReachableForTravel, interPrefectureAccess } from '../../core/progression/interPrefecture';
import { canChallengeIslandBoss } from '../../core/progression/island';
import { midBossFlag, motifStamp, regionBossDefeated } from '../../core/progression/route';
import type { GameState } from '../../core/state/schema';
import { regionMapTile } from '../../shared/regionVisibility';
import type { RegionMiniView } from '../../ui/field/RegionMiniMap';
import type { AreaMark, AreaMapView, AreaMarkKind, PlaceOption } from '../../ui/field/AreaMap';
import type { MapAreaInfo, MapRegionInfo, WorldMapData } from '../../ui/field/worldMapModel';
import { isSpecialtyMotif } from './catalogs';
import { parseInterPrefectureLinkObject, type InterPrefectureLink } from './interPrefectureLink';

const TILE = 16;

type WorldMapArea = WorldMapData['regions'][number]['areas'][number];
const worldAreasByData = new WeakMap<WorldMapData, Map<string, WorldMapArea>>();

export function worldMapArea(data: WorldMapData | undefined, id: string): WorldMapArea | undefined {
  if (!data) return undefined;
  let areas = worldAreasByData.get(data);
  if (!areas) {
    areas = new Map();
    for (const region of data.regions) {
      for (const area of region.areas) {
        if (!areas.has(area.id)) areas.set(area.id, area);
      }
    }
    worldAreasByData.set(data, areas);
  }
  return areas.get(id);
}

/** Phaser に依存しない、Tiled objects レイヤーのうち地図表示に必要な形。 */
export interface MapObject {
  type?: string;
  name?: string;
  x?: number;
  y?: number;
  properties?: readonly { name: string; value: unknown }[];
}

export interface MapBaseDetail {
  key: string;
  width: number;
  height: number;
  tiles: readonly number[];
  land: [number, number, number, number] | null;
  regions?: RegionPartition | null;
}

export interface MapBase extends MapBaseDetail {
  objects: readonly MapObject[];
}

/** Phaser のキャッシュから受け取る Tiled JSON のうち、地図表示に必要な部分。 */
export interface TiledMapSource<T extends MapObject = MapObject> {
  width: number;
  height: number;
  layers: readonly { name: string; data?: number[]; objects?: T[] }[];
  properties?: readonly { name: string; value: unknown }[];
}

export interface RegionPartition {
  ids: string[];
  rows: string[];
}

/** Tiled の regions プロパティを安全に読む。不正・旧形式なら領域なしとして扱う。 */
export function parseRegionPartition(raw: unknown): RegionPartition | null {
  if (typeof raw !== 'string') return null;
  try {
    const data = JSON.parse(raw) as { ids?: unknown; rows?: unknown };
    if (
      !Array.isArray(data.ids) ||
      !data.ids.every((id): id is string => typeof id === 'string') ||
      !Array.isArray(data.rows) ||
      !data.rows.every((row): row is string => typeof row === 'string')
    )
      return null;
    return { ids: data.ids, rows: data.rows };
  } catch {
    return null;
  }
}

const terrainBySource = new WeakMap<TiledMapSource, Omit<MapBaseDetail, 'key'>>();

/** The same field supplies the town, dungeon and outdoor minimaps. */
function minimapTerrain(source: TiledMapSource, background: number[]): Omit<MapBaseDetail, 'key'> {
  const cached = terrainBySource.get(source);
  if (cached) return cached;
  const collision = source.layers.find((layer) => layer.name === 'collision')?.data;
  // フィールド本体では県外の陸も草原（1）として見せる。一方、県地図の詳細には
  // 現在県だけを重ねたいので、「草原だが通れない」県外マスを透明な水面相当に戻す。
  const mask = collision?.length === background.length ? collision : undefined;
  const tiles = mask ? new Array<number>(background.length) : background;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let index = 0; index < background.length; index++) {
    let tile = background[index]!;
    if (mask) {
      if (tile === 1 && mask[index] === 3) tile = 3;
      tiles[index] = tile;
    }
    if (tile === 3) continue;
    const x = index % source.width;
    const y = Math.floor(index / source.width);
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  const land: MapBase['land'] = x0 === Infinity ? null : [x0, y0, x1, y1];
  const result = {
    width: source.width,
    height: source.height,
    tiles,
    land,
    regions: parseRegionPartition(source.properties?.find((property) => property.name === 'regions')?.value),
  };
  terrainBySource.set(source, result);
  return result;
}

export function mapBaseFromTiled<T extends MapObject>(
  key: string,
  source: TiledMapSource<T> | undefined,
): (Omit<MapBase, 'objects'> & { objects: T[] }) | null {
  const background = source?.layers.find((layer) => layer.name === 'background')?.data;
  if (!source || !background) return null;
  return {
    ...minimapTerrain(source, background),
    key,
    objects: [...(source.layers.find((layer) => layer.name === 'objects')?.objects ?? [])],
  };
}

const visibleRegionCache = new WeakMap<
  RegionPartition,
  {
    source: readonly number[];
    width: number;
    tiles: readonly number[];
    signature: string;
    hidden: (x: number, y: number) => boolean;
  }
>();

function visibleRegionTiles(
  base: MapBaseDetail,
  area: Area | undefined,
  game: GameState | undefined,
  revealAll: boolean,
): { tiles: readonly number[]; signature: string; hidden: (x: number, y: number) => boolean } {
  const grid = base.regions;
  if (!grid || !area?.regions.length) return { tiles: base.tiles, signature: '', hidden: () => false };
  const open = new Set(area.regions.filter((region) => revealAll || region.start).map((region) => region.id));
  if (!revealAll)
    for (const gate of area.regionGates)
      if (regionBossDefeated(game?.progress, area.id, gate.openedBy))
        gate.between.forEach((id) => open.add(id));
  const signature = [...open].sort().join(',');
  const cached = visibleRegionCache.get(grid);
  if (cached?.signature === signature && cached.source === base.tiles && cached.width === base.width)
    return cached;
  const idAt = (x: number, y: number) => {
    const cell = grid.rows[y]?.[x];
    return cell && cell !== '.' ? (grid.ids[cell.charCodeAt(0) - 97] ?? null) : null;
  };
  const hidden = (x: number, y: number) => {
    const id = idAt(x, y);
    if (id) return !open.has(id);
    if (!grid.rows[y]?.[x]) return false;
    let touchesLockedRegion = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nearbyId = idAt(x + dx, y + dy);
        if (!nearbyId) continue;
        if (open.has(nearbyId)) return false;
        touchesLockedRegion = true;
      }
    }
    return touchesLockedRegion;
  };
  const result = {
    source: base.tiles,
    width: base.width,
    tiles: base.tiles.map((tile, index) =>
      regionMapTile(tile, hidden(index % base.width, Math.floor(index / base.width))),
    ),
    signature,
    hidden,
  };
  visibleRegionCache.set(grid, result);
  return result;
}

/** ワープ先。画面に表示する値と、Scene が移動に使う値をまとめる。 */
export interface MapPlace extends PlaceOption {
  map: string;
  spawn: string;
  tile?: [number, number];
}

export interface Enclave {
  enclaveId: string;
  name: string;
}

type Sign = { motif: Area['motifs'][number]; stamp: string; kind: 'sign-off' | 'sign-todo' | 'sign-done' };
type Box = { motif: Area['motifs'][number]; stamp: string; opened: boolean };

const objectProp = (object: MapObject, name: string): unknown =>
  object.properties?.find((property) => property.name === name)?.value;

const objectTile = (object: MapObject): [number, number] => [
  Math.floor((object.x ?? 0) / TILE),
  Math.floor((object.y ?? 0) / TILE),
];

export function mapEntranceTile(base: MapBase, targetMap: string): [number, number] | null {
  if (base.key === targetMap) return null;
  const gate = base.objects.find(
    (object) => object.type === 'transition' && objectProp(object, 'targetMap') === targetMap,
  );
  return gate ? objectTile(gate) : null;
}

function signFor(object: MapObject, mapKey: string, area: Area, game: GameState | undefined): Sign | null {
  const event =
    object.type === 'event'
      ? area.events.find(
          (candidate) => candidate.trigger.map === mapKey && candidate.trigger.objectName === object.name,
        )
      : undefined;
  const motifId = object.type === 'landmark' ? objectProp(object, 'motifId') : event?.motifId;
  const motif = area.motifs.find((candidate) => candidate.id === motifId);
  if (!motif) return null;
  const stamp = motifStamp(area.id, motif.id);
  const found = game?.dex.motifs.includes(stamp) ?? false;
  const done = !event || (game?.progress.eventsDone.includes(event.id) ?? false);
  return { motif, stamp, kind: !found ? 'sign-off' : done ? 'sign-done' : 'sign-todo' };
}

function boxFor(object: MapObject, area: Area, game: GameState | undefined): Box | null {
  const motif = area.motifs.find((candidate) => candidate.id === objectProp(object, 'motifId'));
  if (!motif) return null;
  const stamp = motifStamp(area.id, motif.id);
  return { motif, stamp, opened: game?.dex.motifs.includes(stamp) ?? false };
}

/** フィールドと県地図で同じ交通種別を表示する。 */
function interPrefectureMarkKind(link: InterPrefectureLink): AreaMarkKind {
  if (link.travelMode === 'rail') return 'rail';
  if (link.travelMode === 'ferry' || link.infrastructure === 'seaRoute') return 'ship';
  if (link.infrastructure === 'bridge') return 'bridge';
  if (link.infrastructure === 'tunnel') return 'tunnel';
  return 'gate';
}

/** 県の全体地図に描く地形、印、主人公位置を組み立てる。 */
export function areaMapView(input: {
  base: MapBase | null;
  area: Area | undefined;
  game: GameState | undefined;
  /** 県境リンクの正確な行先名と解放状態を表示するための読み取り専用索引。 */
  content?: Pick<ContentIndex, 'world' | 'areas'>;
  currentMapKey: string;
  heroTile: [number, number] | null;
  region: RegionMiniView | null;
  revealAll?: boolean;
}): AreaMapView | null {
  const { base, area, game, content, currentMapKey, heroTile, region, revealAll = false } = input;
  if (!base) return null;
  const visible = visibleRegionTiles(base, area, game, revealAll);
  const onBase = base.key === currentMapKey;
  let hero = onBase ? heroTile : null;
  const marks: AreaMark[] = [];
  for (const object of base.objects) {
    const [x, y] = objectTile(object);
    if (visible.hidden(x, y)) continue;
    if (object.type === 'transition') {
      const target = String(objectProp(object, 'targetMap') ?? '');
      const secret = area?.secret && target === `${area.id}-secret`;
      const kind = target.endsWith('-town')
        ? 'town'
        : target.endsWith('-dungeon') || secret
          ? 'dungeon'
          : 'ship';
      marks.push({ x, y, kind });
      if (!onBase && target === currentMapKey) hero = [x, y];
    } else if (object.type === 'regionBoss' && area) {
      const regionId = String(objectProp(object, 'region') ?? '');
      if (regionId && (revealAll || !regionBossDefeated(game?.progress, area.id, regionId)))
        marks.push({ x, y, kind: 'boss', regionId });
    } else if (object.type === 'midboss' && area?.midBoss) {
      const beaten = game?.progress.eventsDone.includes(midBossFlag(area.id)) ?? false;
      if (!beaten) marks.push({ x, y, kind: 'boss' });
    } else if (object.type === 'interPrefectureLink') {
      if (!area) continue;
      const link = parseInterPrefectureLinkObject(area.id, object);
      if (!link) continue;
      marks.push({
        x,
        y,
        kind: interPrefectureMarkKind(link),
        open: Boolean(
          content && game && interPrefectureAccess(content.world, link, game.progress, revealAll).open,
        ),
        destination: content?.areas.get(link.targetArea)?.name ?? link.targetArea,
      });
    } else if ((object.type === 'event' || object.type === 'landmark') && area) {
      const sign = signFor(object, base.key, area, game);
      if (sign) marks.push({ x, y, kind: sign.kind });
    } else if (object.type === 'specialty' && area) {
      const box = boxFor(object, area, game);
      if (box) marks.push({ x, y, kind: box.opened ? 'box-open' : 'box' });
    }
  }
  return {
    key: `${base.key}#${visible.signature}`,
    width: base.width,
    height: base.height,
    tiles: visible.tiles,
    marks,
    hero,
    region,
    journalRegions:
      base.regions && area
        ? {
            rows: base.regions.rows,
            ids: base.regions.ids,
            names: base.regions.ids.map((id) => area.regions.find((entry) => entry.id === id)?.name ?? ''),
          }
        : null,
  };
}

/** 地図からワープできる訪問済みの場所・発見済みの名所を抽出する。 */
export function mapPlaces(input: {
  base: MapBase | null;
  area: Area | undefined;
  game: GameState | undefined;
  revealAll: boolean;
  enclaves: readonly Enclave[];
  labels: { town: string; dungeon: string };
}): MapPlace[] {
  const { base, area, game, revealAll, enclaves, labels } = input;
  if (!base || !area || !game) return [];
  const been = (key: string) =>
    revealAll ||
    ((game.progress.counters[`visit:${key}`] ?? 0) > 0 &&
      !developerVisitQuarantined(game.progress.counters, key));
  const maps: MapPlace[] = [];
  const signs: MapPlace[] = [];
  for (const object of base.objects) {
    const at = objectTile(object);
    if (object.type === 'transition') {
      const target = String(objectProp(object, 'targetMap') ?? '');
      if (target === base.key || !been(target) || maps.some((place) => place.map === target)) continue;
      const enclave = enclaves.find((candidate) => candidate.enclaveId === target);
      const town = target.endsWith('-town');
      const secret = target === `${area.id}-secret` ? area.secret : undefined;
      const dungeon = target.endsWith('-dungeon');
      maps.push({
        id: `map:${target}`,
        name: town
          ? (area.town?.name ?? labels.town)
          : dungeon
            ? labels.dungeon
            : (secret?.name ?? enclave?.name ?? area.name),
        icon: town ? 'town' : dungeon || secret ? 'dungeon' : enclave ? 'ship' : 'field',
        at,
        map: target,
        spawn: 'spawn',
      });
    } else if (object.type === 'event' || object.type === 'landmark') {
      const sign = signFor(object, base.key, area, game);
      if (!sign || (sign.kind === 'sign-off' && !revealAll)) continue;
      signs.push({
        id: `sign:${sign.stamp}`,
        name: sign.motif.name,
        icon: 'star',
        at,
        map: base.key,
        spawn: 'spawn',
        tile: at,
      });
    } else if (object.type === 'specialty') {
      const box = boxFor(object, area, game);
      if (!box?.opened) continue;
      signs.push({
        id: `box:${box.stamp}`,
        name: box.motif.name,
        icon: 'chest',
        at,
        map: base.key,
        spawn: 'spawn',
        tile: at,
      });
    }
  }
  return [...maps, ...signs];
}

/** セーブの訪問記録を、全国地図で使う県IDの集合へ変換する。 */
export function visitedAreaIds(
  currentAreaId: string,
  game: GameState | undefined,
  content: ContentIndex | undefined,
  revealAll: boolean,
): Set<string> {
  const visited = new Set([currentAreaId]);
  if (revealAll) for (const id of content?.areas.keys() ?? []) visited.add(id);
  for (const [key, count] of Object.entries(game?.progress.counters ?? {})) {
    const areaId = key.startsWith('visit:') ? key.slice('visit:'.length).split('-')[0] : undefined;
    const mapKey = key.startsWith('visit:') ? key.slice('visit:'.length) : '';
    if (
      areaId &&
      count > 0 &&
      content &&
      game &&
      !developerVisitQuarantined(game.progress.counters, mapKey) &&
      areaReachableForTravel(content.world, areaId, game.progress)
    )
      visited.add(areaId);
  }
  return visited;
}

type RegionFocus = NonNullable<RegionMiniView['focus']>;
const regionFocusByRows = new WeakMap<readonly string[], Map<string, RegionFocus>>();

function regionFocus(rows: readonly string[], letter: string): RegionFocus | null {
  let byLetter = regionFocusByRows.get(rows);
  if (!byLetter) {
    const boundsByLetter = new Map<string, RegionFocus>();
    rows.forEach((row, y) =>
      [...row].forEach((cell, x) => {
        if (cell === '.') return;
        const bounds = boundsByLetter.get(cell);
        if (bounds) {
          bounds[0] = Math.min(bounds[0], x);
          bounds[2] = Math.max(bounds[2], x);
          bounds[3] = y;
        } else {
          boundsByLetter.set(cell, [x, y, x, y]);
        }
      }),
    );
    byLetter = boundsByLetter;
    regionFocusByRows.set(rows, byLetter);
  }
  const focus = byLetter.get(letter);
  return focus ? [...focus] : null;
}

/** 左上の地方ミニマップ。現在県の詳細地形と主人公位置だけを重ねる。 */
export function regionMiniMapView(input: {
  data: WorldMapData | undefined;
  areaId: string;
  base: MapBaseDetail | null;
  heroOnBase: [number, number] | null;
  fallbackAt?: () => [number, number] | undefined;
  area?: Area;
  game?: GameState;
  revealAll?: boolean;
}): RegionMiniView | null {
  const region = input.data?.regions.find((candidate) =>
    candidate.areas.some((area) => area.id === input.areaId),
  );
  if (!region) return null;
  const here = region.areas.findIndex((area) => area.id === input.areaId);
  const letter = String.fromCharCode(97 + here);
  const focus = regionFocus(region.rows, letter);
  const land = input.base?.land ?? null;
  const visible = input.base
    ? visibleRegionTiles(input.base, input.area, input.game, input.revealAll ?? false)
    : null;
  const at: [number, number] | undefined =
    land && input.heroOnBase
      ? [
          (input.heroOnBase[0] - land[0] + 0.5) / (land[2] - land[0] + 1),
          (input.heroOnBase[1] - land[1] + 0.5) / (land[3] - land[1] + 1),
        ]
      : input.fallbackAt?.();
  const capital = here >= 0 ? region.areas[here]!.capital : null;
  const hero: [number, number] | null =
    focus && at
      ? [focus[0] + at[0] * (focus[2] - focus[0] + 1), focus[1] + at[1] * (focus[3] - focus[1] + 1)]
      : capital
        ? [capital[0] + 0.5, capital[1] + 0.5]
        : null;
  return {
    id: region.id,
    width: region.width,
    height: region.height,
    rows: region.rows,
    areas: region.areas,
    here,
    hero,
    focus,
    detail:
      input.base && land
        ? {
            key: `${input.base.key}#${visible?.signature ?? ''}`,
            tiles: visible?.tiles ?? input.base.tiles,
            width: input.base.width,
            land,
          }
        : null,
  };
}

/** にほんちずの地方・県ごとの解放状況、スタンプ、中ボス進行を組み立てる。 */
/** フィールド上の現在地を、陸地の外接矩形の中で正規化する。 */
export function worldMapFieldPosition(
  collision: Pick<Phaser.Tilemaps.TilemapLayer, 'forEachTile'>,
  blockedTile: number,
  playerTile: () => [number, number],
): [number, number] | undefined {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  collision.forEachTile((tile) => {
    if (tile.index === blockedTile) return;
    x0 = Math.min(x0, tile.x);
    y0 = Math.min(y0, tile.y);
    x1 = Math.max(x1, tile.x);
    y1 = Math.max(y1, tile.y);
  });
  if (x1 < x0) return undefined;
  const [px, py] = playerTile();
  return [(px - x0 + 0.5) / (x1 - x0 + 1), (py - y0 + 0.5) / (y1 - y0 + 1)];
}

export function worldMapRegionViews(input: {
  data: WorldMapData | undefined;
  content: ContentIndex | undefined;
  game: GameState | undefined;
  visited: Set<string>;
  kana: (ruby: string) => string;
}): MapRegionInfo[] {
  const { data, content, game, visited, kana } = input;
  if (!data || !content) return [];
  const foundMotifs = new Set(game?.dex.motifs);
  const areaSigns = new Set(game?.progress.areaSigns);
  const islands = new Map(content.world.islands.map((island) => [island.id, island]));
  const boss = (area: Area | undefined): MapAreaInfo['boss'] => {
    if (!area?.midBoss) return 'none';
    return game?.progress.eventsDone.includes(midBossFlag(area.id)) ? 'done' : 'yet';
  };
  return data.regions
    .filter((region) => islands.has(region.id))
    .sort((a, b) => islands.get(a.id)!.order - islands.get(b.id)!.order)
    .map((region) => {
      const island = islands.get(region.id)!;
      const foundSigns = island.areas.filter((id) => areaSigns.has(id)).length;
      const cleared = game?.progress.islandsCleared.includes(island.id) ?? false;
      const ready = !!game && canChallengeIslandBoss(content.world, island.id, game.progress);
      return {
        id: region.id,
        name: island.name,
        width: region.width,
        height: region.height,
        panels: region.panels,
        rows: region.rows,
        status: island.status,
        islandBoss: {
          name: content.monsters.get(island.bossId)?.name ?? island.bossId,
          state: cleared ? 'done' : ready ? 'ready' : 'locked',
          foundSigns,
          requiredSigns: island.areas.length,
        },
        areas: region.areas.map((entry): MapAreaInfo => {
          const area = content.areas.get(entry.id);
          const stamps = entry.stamps.flatMap((id) => {
            const motif = area?.motifs.find((candidate) => candidate.id === id);
            if (!motif) return [];
            const box = isSpecialtyMotif(motif) && !area?.events.some((event) => event.motifId === id);
            return [{ name: foundMotifs.has(motifStamp(entry.id, id)) ? kana(motif.name) : null, box }];
          });
          return {
            id: entry.id,
            name: area?.name ?? entry.id,
            capital: entry.capital,
            stamps,
            boss: boss(area),
            visited: island.status === 'playable' && visited.has(entry.id),
          };
        }),
      };
    });
}
