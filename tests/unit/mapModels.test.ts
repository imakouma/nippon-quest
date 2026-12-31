import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { normalizeUnavailableDeveloperTravel } from '../../src/core/progression/developerTravel';
import { midBossFlag, regionBossFlag } from '../../src/core/progression/route';
import {
  areaMapView,
  mapBaseFromTiled,
  mapPlaces,
  parseRegionPartition,
  regionMiniMapView,
  visitedAreaIds,
  worldMapArea,
  worldMapRegionViews,
  type MapBase,
} from '../../src/scenes/overworld/mapModels';
import type { WorldMapData } from '../../src/ui/field/worldMapModel';
import { areaMarkAccessibleLabel } from '../../src/ui/field/AreaMap';
import { stripRuby } from '../../src/ui/ruby';
import { content } from './helpers';

const game = () => createNewGame({ name: 'ハル', grade: 3 }, 1_000);

describe('地図表示モデル', () => {
  it('県境マーカーの種類・行先・開閉状態を読み上げる', () => {
    expect(
      areaMarkAccessibleLabel({
        x: 0,
        y: 0,
        kind: 'bridge',
        destination: '香川県[かがわけん]',
        open: false,
      }),
    ).toBe('香川県へ向かう橋、閉鎖中');
    expect(areaMarkAccessibleLabel({ x: 0, y: 0, kind: 'rail', destination: '岡山県', open: true })).toBe(
      '岡山県へ向かう鉄道、通行可能',
    );
    expect(areaMarkAccessibleLabel({ x: 0, y: 0, kind: 'town' })).toBe('まち');
  });

  it('regions プロパティは壊れていても例外にせず、正しい文字列配列だけ受け取る', () => {
    expect(parseRegionPartition('{broken')).toBeNull();
    expect(parseRegionPartition('{"ids":[1],"rows":["a"]}')).toBeNull();
    expect(parseRegionPartition('{"ids":["north"],"rows":["a."]}')).toEqual({
      ids: ['north'],
      rows: ['a.'],
    });
  });

  it('現在地と訪問記録から解放済み県を作る', async () => {
    const c = await content();
    const state = game();
    state.progress.areaSigns.push('aomori');
    state.progress.counters['visit:iwate-town'] = 1;
    expect([...visitedAreaIds('aomori', state, c, false)].sort()).toEqual(['aomori', 'iwate']);
    expect(visitedAreaIds('aomori', state, c, true).size).toBe(c.areas.size);
  });

  it('旧dev由来の未解放県visitは保持したまま高速移動先に出さない', async () => {
    const c = await content();
    const state = game();
    state.progress.counters['visit:niigata-field'] = 1;

    expect([...visitedAreaIds('aomori', state, c, false)]).toEqual(['aomori']);
    expect(state.progress.counters['visit:niigata-field']).toBe(1);
  });

  it('隔離したvisitは後から県が解放されても、正規到着までは高速移動先に戻さない', async () => {
    const c = await content();
    const state = game();
    state.progress.counters['visit:iwate-town'] = 1;
    const quarantined = normalizeUnavailableDeveloperTravel(state, c.world, true, 2_000);
    quarantined.progress.areaSigns.push('aomori');

    expect([...visitedAreaIds('aomori', quarantined, c, false)]).toEqual(['aomori']);
    expect(quarantined.progress.counters['visit:iwate-town']).toBe(1);
  });

  it('前地方を攻略済みなら旧順序で完了済みの県visitを維持する', async () => {
    const c = await content();
    const state = game();
    state.progress.areaSigns = ['gifu'];
    state.progress.islandsCleared = ['tohoku', 'hokkaido', 'kanto', 'hokuriku', 'koshinetsu'];
    state.progress.counters['visit:gifu-field'] = 1;

    expect(visitedAreaIds('aomori', state, c, false)).toContain('gifu');
  });

  it('Tiled の地形と objects レイヤーから地図の基礎データを作る', () => {
    const base = mapBaseFromTiled('sample-field', {
      width: 3,
      height: 2,
      layers: [
        { name: 'background', data: [3, 1, 3, 3, 1, 1] },
        { name: 'objects', objects: [{ type: 'transition', x: 16, y: 0 }] },
      ],
    });
    expect(base).toMatchObject({ key: 'sample-field', land: [1, 0, 2, 1] });
    expect(base?.objects).toEqual([{ type: 'transition', x: 16, y: 0 }]);
    expect(mapBaseFromTiled('missing', { width: 1, height: 1, layers: [] })).toBeNull();
  });

  it('県地図では陸表示の県外マスを現在県の詳細地形に含めない', () => {
    const source = {
      width: 3,
      height: 1,
      layers: [
        { name: 'background', data: [1, 1, 3] },
        { name: 'collision', data: [0, 3, 3] },
      ],
    };
    const base = mapBaseFromTiled('sample-field', source);
    expect(mapBaseFromTiled('sample-field', source)?.tiles).toBe(base?.tiles);
    const changed = { ...source, layers: [{ name: 'background', data: [1, 1, 1] }] };
    expect(mapBaseFromTiled('sample-field', changed)?.tiles).toEqual([1, 1, 1]);
    expect(base?.tiles).toEqual([1, 3, 3]);
    expect(base?.land).toEqual([0, 0, 0, 0]);
  });

  it('陸が残らないと範囲はなく、寸法の合わない衝突レイヤーでは元の地形を使う', () => {
    const background = [3, 1];
    const field = (collision: number[]) =>
      mapBaseFromTiled('sample-field', {
        width: 2,
        height: 1,
        layers: [
          { name: 'background', data: background },
          { name: 'collision', data: collision },
        ],
      });
    expect(field([0, 3])).toMatchObject({ tiles: [3, 3], land: null });
    const unmasked = field([3]);
    expect(unmasked?.tiles).toBe(background);
    expect(unmasked?.land).toEqual([1, 0, 1, 0]);
  });

  it('県のスタンプを調べるとき同じ全国地図の県一覧を再走査しない', () => {
    const data = JSON.parse(
      readFileSync(new URL('../../public/worldmap.json', import.meta.url), 'utf8'),
    ) as WorldMapData;
    let listsRead = 0;
    const world = {
      regions: data.regions.map((region) => ({
        ...region,
        get areas() {
          listsRead++;
          return region.areas;
        },
      })),
    };
    const aomori = worldMapArea(world, 'aomori')!;
    expect(aomori.stamps.length).toBeGreaterThan(0);
    expect(listsRead).toBe(data.regions.length);
    expect(worldMapArea(world, 'iwate')?.stamps.length).toBeGreaterThan(0);
    expect(worldMapArea(world, 'missing')).toBeUndefined();
    expect(listsRead).toBe(data.regions.length);

    const changed = { regions: [{ ...data.regions[0]!, areas: [{ ...aomori, stamps: [] }, aomori] }] };
    expect(worldMapArea(changed, 'aomori')?.stamps).toEqual([]);
  });

  it('地方ミニマップに現在県の詳細地形と主人公位置を重ねる', () => {
    const data: WorldMapData = {
      regions: [
        {
          id: 'tohoku',
          width: 2,
          height: 1,
          panels: [
            {
              bbox: [140, 40, 142, 41],
              proj: { lon0: 140, lat0: 41, kx: 1, ky: 1, ox: 0, oy: 0 },
            },
          ],
          rows: ['ab'],
          areas: [
            { id: 'aomori', capital: [0, 0], stamps: [] },
            { id: 'iwate', capital: [1, 0], stamps: [] },
          ],
        },
      ],
    };
    let fallbackCalls = 0;
    const fallbackAt = (): [number, number] => {
      fallbackCalls += 1;
      return [0.25, 0.5];
    };
    const view = regionMiniMapView({
      data,
      areaId: 'aomori',
      base: { key: 'aomori-field', width: 4, height: 2, tiles: Array(8).fill(1), land: [0, 0, 3, 1] },
      heroOnBase: [3, 1],
      fallbackAt,
    });
    expect(view).toMatchObject({ id: 'tohoku', here: 0 });
    expect(view?.hero).toEqual([0.875, 0.75]);
    expect(fallbackCalls).toBe(0);
    expect(
      regionMiniMapView({ data, areaId: 'aomori', base: null, heroOnBase: null, fallbackAt })?.hero,
    ).toEqual([0.25, 0.5]);
    expect(fallbackCalls).toBe(1);
  });

  it('移動中は地形の表示結果を再利用し、開放状態が変われば更新する', async () => {
    const c = await content();
    const area = c.areas.get('aomori')!;
    const data = JSON.parse(
      readFileSync(new URL('../../public/worldmap.json', import.meta.url), 'utf8'),
    ) as WorldMapData;
    const base = {
      key: 'aomori-field',
      width: 2,
      height: 1,
      tiles: [1, 1],
      land: [0, 0, 1, 0] as [number, number, number, number],
      regions: { ids: area.regions.map((region) => region.id), rows: ['ab'] },
    };
    const input = {
      data,
      areaId: 'aomori',
      base,
      area,
      game: game(),
      heroOnBase: [0, 0] as [number, number],
    };
    const first = regionMiniMapView(input)!;
    const moved = regionMiniMapView({ ...input, heroOnBase: [1, 0] })!;
    const indoors = regionMiniMapView({ ...input, base: { ...base } })!;
    expect(indoors.detail?.tiles).toBe(first.detail?.tiles);
    const replacement = regionMiniMapView({ ...input, base: { ...base, tiles: [3, 1] } })!;
    expect(replacement.detail?.tiles).not.toBe(first.detail?.tiles);
    expect(moved.detail?.tiles).toBe(first.detail?.tiles);
    expect(moved.hero).not.toEqual(first.hero);
    const revealed = regionMiniMapView({ ...input, revealAll: true })!;
    expect(revealed.detail?.tiles).not.toBe(first.detail?.tiles);
  });

  it('霧の境界は開放地区を優先し、地区に接しないセルの近傍を一度だけ調べる', async () => {
    const c = await content();
    const area = c.areas.get('aomori')!;
    const data = JSON.parse(
      readFileSync(new URL('../../public/worldmap.json', import.meta.url), 'utf8'),
    ) as WorldMapData;
    const ids = [
      area.regions.find((region) => region.start)!.id,
      area.regions.find((region) => !region.start)!.id,
    ];
    const tilesFor = (rows: string[]) =>
      regionMiniMapView({
        data,
        areaId: area.id,
        area,
        base: {
          key: 'aomori-field',
          width: rows[0]!.length,
          height: 1,
          tiles: Array(rows[0]!.length).fill(1),
          land: [0, 0, rows[0]!.length - 1, 0],
          regions: { ids, rows },
        },
        heroOnBase: [0, 0],
      })?.detail?.tiles;

    expect(tilesFor(['a.b...'])).toEqual([1, 1, -1, -1, 1, 1]);
    let rowReads = 0;
    const isolated = new Proxy(['.'], {
      get(rows, key, receiver) {
        if (key === '-1' || key === '0' || key === '1') rowReads++;
        return Reflect.get(rows, key, receiver);
      },
    });
    expect(tilesFor(isolated)).toEqual([1]);
    expect(rowReads).toBe(14);
  });

  it('同じ地方の県境は一度だけ走査し、別の地図では範囲を更新する', () => {
    const data = JSON.parse(
      readFileSync(new URL('../../public/worldmap.json', import.meta.url), 'utf8'),
    ) as WorldMapData;
    const tohoku = data.regions.find(({ id }) => id === 'tohoku')!;
    const scan = vi.spyOn(tohoku.rows, 'forEach');
    const input = { data, areaId: 'aomori', base: null, heroOnBase: null };
    const aomori = regionMiniMapView({ ...input, fallbackAt: () => [0.2, 0.2] })!;
    const moved = regionMiniMapView({ ...input, fallbackAt: () => [0.8, 0.8] })!;
    const iwate = regionMiniMapView({ ...input, areaId: 'iwate' })!;
    expect(aomori.focus).toEqual(moved.focus);
    expect(aomori.hero).not.toEqual(moved.hero);
    expect(aomori.focus).not.toEqual(iwate.focus);
    expect(scan).toHaveBeenCalledTimes(1);

    const changed = { regions: [{ ...tohoku, rows: ['.a', 'aa'] }] };
    expect(regionMiniMapView({ ...input, data: changed })?.focus).toEqual([0, 0, 1, 1]);
  });

  it('全国地図に島の進行と県のロック状態を出す', async () => {
    const c = await content();
    const data = JSON.parse(
      readFileSync(new URL('../../public/worldmap.json', import.meta.url), 'utf8'),
    ) as WorldMapData;
    const state = game();
    const areaIds = ['aomori', 'iwate'];
    state.progress.areaSigns = [...areaIds, areaIds[0]!];
    const signCheck = vi.spyOn(state.progress.areaSigns, 'includes');
    const entries = data.regions.find((region) => region.id === 'tohoku')!.areas;
    const stamps = areaIds.map((id) => `${id}.${entries.find((entry) => entry.id === id)!.stamps[0]}`);
    const history = [...Array.from({ length: 500 }, (_, index) => `outside.${index}`), ...stamps, stamps[0]!];
    let reads = 0;
    state.dex.motifs = new Proxy(history, {
      get(target, key, receiver) {
        if (typeof key === 'string' && /^\d+$/.test(key)) reads++;
        return Reflect.get(target, key, receiver);
      },
    });
    const regions = worldMapRegionViews({
      data,
      content: c,
      game: state,
      visited: new Set(['aomori']),
      kana: (value) => stripRuby(value, 'kana'),
    });
    const tohoku = regions.find((region) => region.id === 'tohoku');
    expect(tohoku?.islandBoss.foundSigns).toBe(2);
    expect(signCheck.mock.calls.length).toBeLessThan(c.areas.size);
    expect(tohoku?.areas.find((area) => area.id === 'aomori')?.visited).toBe(true);
    expect(tohoku?.areas.find((area) => area.id === 'iwate')?.visited).toBe(false);
    for (const id of areaIds) {
      const found = tohoku?.areas.find((area) => area.id === id)?.stamps;
      expect(found?.filter((stamp) => stamp.name !== null)).toHaveLength(1);
      expect(found?.some((stamp) => stamp.name === null)).toBe(true);
    }
    expect(reads).toBe(history.length);
  });

  it('県地図の印とワープ先を、Tiled オブジェクトと進行データから作る', async () => {
    const c = await content();
    const area = c.areas.get('aomori')!;
    const state = game();
    state.progress.counters['visit:aomori-town'] = 1;
    state.dex.motifs.push('aomori.ringo');
    const base: MapBase = {
      key: 'aomori-field',
      width: 4,
      height: 2,
      tiles: Array(8).fill(1),
      land: [0, 0, 3, 1],
      objects: [
        { type: 'transition', x: 16, y: 0, properties: [{ name: 'targetMap', value: 'aomori-town' }] },
        { type: 'event', name: 'ev_ringoen', x: 32, y: 0 },
        { type: 'specialty', x: 48, y: 0, properties: [{ name: 'motifId', value: 'ringo' }] },
        { type: 'midboss', x: 0, y: 16 },
      ],
    };
    const view = areaMapView({
      base,
      area,
      game: state,
      currentMapKey: 'aomori-town',
      heroTile: null,
      region: null,
    });
    expect(view?.hero).toEqual([1, 0]);
    expect(view?.marks.map((mark) => mark.kind)).toEqual(['town', 'sign-todo', 'box-open', 'boss']);
    expect(
      mapPlaces({
        base,
        area,
        game: state,
        revealAll: false,
        enclaves: [],
        labels: { town: 'まち', dungeon: 'ダンジョン' },
      }).map((place) => place.id),
    ).toEqual(['map:aomori-town', 'sign:aomori.ringo', 'box:aomori.ringo']);
  });

  it('討伐済みの地方ボスの位置は開発者モードの県地図で確認できる', async () => {
    const area = (await content()).areas.get('aomori')!;
    const state = game();
    const regionId = area.regions.find((region) => region.boss)!.id;
    state.progress.eventsDone.push(regionBossFlag(area.id, regionId));
    const base: MapBase = {
      key: 'aomori-field',
      width: 1,
      height: 1,
      tiles: [1],
      land: [0, 0, 0, 0],
      objects: [{ type: 'regionBoss', x: 0, y: 0, properties: [{ name: 'region', value: regionId }] }],
    };
    const input = { base, area, game: state, currentMapKey: base.key, heroTile: null, region: null };
    expect(areaMapView(input)?.marks).toEqual([]);
    expect(areaMapView({ ...input, revealAll: true })?.marks).toEqual([
      { x: 0, y: 0, kind: 'boss', regionId },
    ]);
  });

  it('天守を訪問してから、その名称と入口を県地図に出す', async () => {
    const c = await content();
    const area = c.areas.get('aomori')!;
    const state = game();
    const base: MapBase = {
      key: 'aomori-field',
      width: 4,
      height: 2,
      tiles: Array(8).fill(1),
      land: [0, 0, 3, 1],
      objects: [
        {
          type: 'transition',
          name: 'to_secret',
          x: 16,
          y: 0,
          properties: [{ name: 'targetMap', value: 'aomori-secret' }],
        },
      ],
    };
    const input = {
      base,
      area,
      game: state,
      revealAll: false,
      enclaves: [],
      labels: { town: 'まち', dungeon: 'ダンジョン' },
    };

    expect(mapPlaces(input)).toEqual([]);
    state.progress.counters['visit:aomori-secret'] = 1;
    expect(mapPlaces(input)).toMatchObject([
      { name: '弘前城[ひろさきじょう] 天守[てんしゅ]', icon: 'dungeon', map: 'aomori-secret', at: [1, 0] },
    ]);
    expect(areaMapView({ ...input, currentMapKey: base.key, heroTile: null, region: null })?.marks).toEqual([
      { x: 1, y: 0, kind: 'dungeon' },
    ]);
  });

  it('中ボス撃破後は跡地をワープ表示せず、実際の県境門・交通入口を表示する', async () => {
    const c = await content();
    const area = c.areas.get('hokkaido')!;
    const state = game();
    state.progress.eventsDone.push(midBossFlag('hokkaido'));
    const base: MapBase = {
      key: 'hokkaido-field',
      width: 4,
      height: 2,
      tiles: Array(8).fill(1),
      land: [0, 0, 3, 1],
      objects: [
        { type: 'midboss', x: 0, y: 0 },
        {
          type: 'interPrefectureLink',
          x: 16,
          y: 0,
          properties: [
            { name: 'linkId', value: 'aomori-hokkaido-seikan' },
            { name: 'targetArea', value: 'aomori' },
            { name: 'targetMap', value: 'aomori-field' },
            { name: 'targetSpawn', value: 'from_aomori-hokkaido-seikan' },
            { name: 'firstTargetSpawn', value: 'from_aomori-hokkaido-seikan' },
            { name: 'infrastructure', value: 'tunnel' },
            { name: 'travelMode', value: 'rail' },
            { name: 'unlockRole', value: 'chapter' },
          ],
        },
        {
          type: 'interPrefectureLink',
          x: 32,
          y: 0,
          properties: [
            { name: 'linkId', value: 'hokkaido-ibaraki-ferry' },
            { name: 'targetArea', value: 'ibaraki' },
            { name: 'targetMap', value: 'ibaraki-field' },
            { name: 'targetSpawn', value: 'from_hokkaido-ibaraki-ferry' },
            { name: 'firstTargetSpawn', value: 'from_hokkaido-ibaraki-ferry' },
            { name: 'infrastructure', value: 'seaRoute' },
            { name: 'travelMode', value: 'ferry' },
            { name: 'unlockRole', value: 'chapter' },
          ],
        },
      ],
    };

    const view = areaMapView({
      base,
      area,
      game: state,
      content: c,
      currentMapKey: base.key,
      heroTile: [0, 1],
      region: null,
    });

    expect(view?.marks).toEqual([
      {
        x: 1,
        y: 0,
        kind: 'rail',
        open: false,
        destination: c.areas.get('aomori')?.name,
      },
      {
        x: 2,
        y: 0,
        kind: 'ship',
        open: false,
        destination: c.areas.get('ibaraki')?.name,
      },
    ]);
  });

  it.each([
    ['aomori', 'iwate', 'land-aomori-iwate', 'landBorder', 'walk', undefined, 'gate'],
    ['hiroshima', 'ehime', 'hiroshima-ehime-bridge', 'bridge', 'roadVehicle', 'chapter', 'bridge'],
    ['yamaguchi', 'fukuoka', 'yamaguchi-fukuoka-kanmon', 'tunnel', 'walk', 'chapter', 'tunnel'],
    ['aomori', 'hokkaido', 'aomori-hokkaido-seikan', 'tunnel', 'rail', 'chapter', 'rail'],
    ['hokkaido', 'ibaraki', 'hokkaido-ibaraki-ferry', 'seaRoute', 'ferry', 'chapter', 'ship'],
  ] as const)(
    '県境リンク %s → %s を交通種別・開閉状態・行先つきで表示する',
    async (current, target, id, infrastructure, travelMode, unlockRole, kind) => {
      const c = await content();
      const properties = [
        { name: 'linkId', value: id },
        { name: 'targetArea', value: target },
        { name: 'targetMap', value: `${target}-field` },
        { name: 'targetSpawn', value: `from_${id}` },
        { name: 'firstTargetSpawn', value: `from_${id}` },
        { name: 'infrastructure', value: infrastructure },
        { name: 'travelMode', value: travelMode },
        ...(unlockRole ? [{ name: 'unlockRole', value: unlockRole }] : []),
      ];
      const base: MapBase = {
        key: `${current}-field`,
        width: 1,
        height: 1,
        tiles: [1],
        land: [0, 0, 0, 0],
        objects: [{ type: 'interPrefectureLink', x: 0, y: 0, properties }],
      };

      expect(
        areaMapView({
          base,
          area: c.areas.get(current),
          game: game(),
          content: c,
          currentMapKey: base.key,
          heroTile: null,
          region: null,
          revealAll: true,
        })?.marks,
      ).toEqual([
        {
          x: 0,
          y: 0,
          kind,
          open: true,
          destination: c.areas.get(target)?.name,
        },
      ]);
    },
  );
});
