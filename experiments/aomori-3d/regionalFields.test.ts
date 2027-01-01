import { bridgeSpans, bridgeTile } from '../../src/core/world/walkBridges';
import { expect, test } from 'vitest';
import { canTraverseElevation } from '../../src/core/world/terrainElevation';
import { createField } from './fieldModel';
import { areas, regionIds, routeFor, selectRegion } from './regions';

const expected = [
  ['hokkaido', 33, 55, 60],
  ['aomori', 61, 69, 60],
  ['iwate', 20, 39, 60],
  ['akita', 19, 46, 80],
  ['miyagi', 34, 54, 60],
  ['yamagata', 40, 61, 60],
  ['fukushima', 53, 16, 70],
  ['ibaraki', 46, 48, 60],
  ['tochigi', 35, 47, 60],
  ['gunma', 41, 52, 60],
  ['saitama', 73, 44, 62],
  ['chiba', 25, 40, 60],
  ['tokyo', 79, 31, 50],
  ['kanagawa', 72, 31, 70],
  ['tokyo-enclave', 25, 15, 10],
  ['niigata', 55, 35, 60],
  ['niigata-enclave', 25, 34, 10],
  ['toyama', 34, 30, 60],
  ['ishikawa', 21, 60, 60],
  ['fukui', 58, 25, 60],
  ['nagano', 35, 22, 60],
  ['yamanashi', 30, 31, 60],
  ['shizuoka', 51, 48, 60],
  ['aichi', 18, 24, 70],
  ['gifu', 23, 64, 60],
  ['mie', 33, 34, 60],
  ['shiga', 10, 68, 70],
  ['kyoto', 62, 65, 60],
  ['hyogo', 47, 60, 60],
  ['osaka', 41, 45, 64],
  ['nara', 25, 13, 60],
  ['wakayama', 14, 18, 60],
  ['hyogo-enclave', 38, 7, 0],
  ['tottori', 83, 14, 60],
  ['shimane', 78, 14, 40],
  ['okayama', 40, 51, 60],
  ['hiroshima', 24, 49, 60],
  ['yamaguchi', 44, 40, 60],
  ['shimane-enclave', 55, 29, 20],
  ['tokushima', 69, 21, 60],
  ['kagawa', 59, 34, 60],
  ['ehime', 41, 33, 60],
  ['kochi', 60, 26, 70],
  ['fukuoka', 29, 38, 60],
  ['saga', 57, 47, 60],
  ['nagasaki', 33, 72, 59],
  ['kumamoto', 46, 31, 60],
  ['oita', 50, 41, 60],
  ['miyazaki', 38, 58, 60],
  ['kagoshima', 29, 51, 47],
  ['okinawa', 10, 74, 62],
  ['nagasaki-enclave', 32, 47, 31],
  ['kumamoto-enclave', 28, 26, 0],
  ['kagoshima-enclave', 8, 33, 23],
  ['okinawa-enclave', 64, 40, 40],
] as const;

test.each(expected)('%s の原図・通行判定・出発点と県境のつながり', (id, x, z, count) => {
  const source = areas[id];
  const world = createField(id);
  expect(world.base.key).toBe(id.endsWith('-enclave') ? id : id + '-field');
  expect(world.start).toEqual({ x, z });
  expect(world.walkable(world.start)).toBe(true);
  expect(world.landmarks).toHaveLength(count);
  expect(world.background).toEqual(source.map.layers.find((l) => l.name === 'background')!.data);
  const deck = new Set<number>();
  for (const o of world.landmarks) {
    for (const site of bridgeSpans(o.name))
      for (const step of [-1, 0, 1]) {
        const tile = bridgeTile(site, step);
        if (world.tileAt(tile.x, tile.z) === 3) deck.add(tile.z * world.fieldWidth + tile.x);
      }
  }
  const blocked = source.map.layers.find((l) => l.name === 'collision')!.data!;
  expect(
    blocked.some(
      (value, i) =>
        value &&
        !deck.has(i) &&
        world.walkable({ x: i % world.fieldWidth, z: Math.floor(i / world.fieldWidth) }),
    ),
  ).toBe(false);
  expect(world.walkable({ x: -1, z })).toBe(false);
  expect(world.regionName(world.start)).toBeTruthy();
  // A valid spawn on each side is insufficient if the gate is cut off behind a model.
  const queue = [world.start];
  const index = (x: number, z: number) => z * world.fieldWidth + x;
  const seen = new Set([index(x, z)]);
  for (const from of queue) {
    for (const [dx, dz] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ] as const) {
      const to = { x: from.x + dx, z: from.z + dz };
      if (seen.has(index(to.x, to.z)) || !world.walkable(to)) continue;
      if (!canTraverseElevation(world.level(from.x, from.z), world.level(to.x, to.z))) continue;
      queue.push(to);
      seen.add(index(to.x, to.z));
    }
  }
  const gates = world.objects.filter((o) => o.type === 'interPrefectureLink');
  for (const gate of gates) {
    const target = gate.properties!.find((p) => p.name === 'targetArea')!.value as string;
    const tile = { x: gate.x / world.tileSize, z: gate.y / world.tileSize };
    const travel = world.nearbyPlace(tile)?.travel;
    if (!Object.hasOwn(areas, target)) {
      expect(travel).toBeUndefined();
      continue;
    }
    expect(seen.has(index(tile.x, tile.z)), gate.name).toBe(true);
    expect(travel?.region).toBe(target);
    const arrival = createField(travel!.region, travel!.spawn);
    expect(arrival.walkable(arrival.start)).toBe(true);
    const spawn = arrival.objects.find((o) => o.name === travel!.spawn && o.type === 'spawn')!;
    expect(arrival.start).toEqual({ x: spawn.x / arrival.tileSize, z: spawn.y / arrival.tileSize });
    expect(arrival.nearbyPlace(arrival.start)?.travel?.region).toBe(id);
  }
});
test('対象外の地域や不正な到着地点を指定しても通常の開始地点で開く', () => {
  expect(selectRegion('toString')).toBe('aomori');
  expect(selectRegion('tokyo')).toBe('tokyo');
  expect(selectRegion('nagano')).toBe('nagano');
  expect(selectRegion('kyoto')).toBe('kyoto');
  expect(selectRegion('unknown-region')).toBe('aomori');
  expect(selectRegion(null)).toBe('aomori');
  expect(createField('hokkaido', 'missing-entrance').start).toEqual({ x: 33, z: 55 });
  expect(createField('hokkaido', 'from_town').start).toEqual({ x: 33, z: 54 });
  expect(routeFor('hokkaido')).toBe('?region=hokkaido');
});

test('東京港と島しょ部の全航路は原図の乗り場で調べて相手側の指定位置に着く', () => {
  const islands = createField('tokyo-enclave');
  const tokyo = createField('tokyo');
  for (const field of [tokyo, islands]) {
    const docks = field.objects.filter(
      (o) =>
        o.type === 'transition' &&
        o.properties?.some(
          (p) => p.name === 'targetMap' && ['tokyo-enclave', 'tokyo-field'].includes(String(p.value)),
        ),
    );
    expect(docks).toHaveLength(field === tokyo ? 1 : 9);
    for (const dock of docks) {
      const tile = { x: dock.x / field.tileSize, z: dock.y / field.tileSize };
      const destination = field.nearbyPlace(tile)?.travel;
      expect(destination, dock.name).toBeDefined();
      const { region, spawn } = destination!;
      const arrival = createField(region, spawn);
      const original = arrival.objects.find((o) => o.type === 'spawn' && o.name === spawn)!;
      expect(spawn).toBe(dock.properties!.find((p) => p.name === 'targetSpawn')!.value);
      expect(arrival.start).toEqual({ x: original.x / arrival.tileSize, z: original.y / arrival.tileSize });
      expect(arrival.walkable(arrival.start)).toBe(true);
      // Several return berths on Oshima are diagonally inland from the pier.
      const { x, z } = arrival.start;
      const approach = [arrival.start, { x, z: z - 1 }, { x: x + 1, z }, { x, z: z + 1 }, { x: x - 1, z }];
      expect(
        approach.some((p) => arrival.walkable(p) && arrival.nearbyPlace(p)?.travel?.region === field.id),
        dock.name,
      ).toBe(true);
    }
  }
});

test('島のミニ地図には東京本土の輪郭を重ねず、実際の島の位置を使う', async () => {
  const { fieldMap } = await import('./miniMap');
  const island = createField('tokyo-enclave', 'ferry_arrive_3');
  const chart = fieldMap(island.start, island);
  expect(chart.id).toBe('tokyo-enclave');
  expect(chart.hero).toEqual([138.5, 39.5]);
  expect(chart.detail?.tiles).toBe(island.base.tiles);
  expect(chart.width).toBe(island.fieldWidth);
  expect(chart.height).toBe(island.fieldHeight);
});

test('解説が未収録の関東の名所も、本編にある名称と地域を調べられる', () => {
  const field = createField('tokyo');
  expect(field.nearbyPlace({ x: 79, z: 32 })).toMatchObject({
    name: '国立代々木競技場 第一体育館',
    detail: '西部・北部',
  });
});

test('新潟港から佐渡へ、島の船着き場から本土へ原図と同じ位置で往復する', async () => {
  const { fieldMap } = await import('./miniMap');
  const port = createField('niigata', 'from_niigata-enclave');
  expect(port.start).toEqual({ x: 44, z: 50 });
  expect(port.nearbyPlace(port.start)?.travel).toEqual({ region: 'niigata-enclave', spawn: 'from_field' });
  const sado = createField('niigata-enclave', 'from_field');
  expect(sado.start).toEqual({ x: 25, z: 34 });
  expect(sado.nearbyPlace(sado.start)?.travel).toEqual({ region: 'niigata', spawn: 'from_niigata-enclave' });
  expect(fieldMap(sado.start, sado)).toMatchObject({
    id: 'niigata-enclave',
    width: 43,
    height: 70,
    hero: [25.5, 34.5],
  });
  expect(createField('niigata', 'from_town').start).toEqual({ x: 55, z: 34 });
});

test('中部には本編の北陸・甲信・東海と佐渡を過不足なく表示する', async () => {
  const { regionIds, travelGroup } = await import('./regions');
  const { default: japan } = await import('../../content/world/japan.json');
  const mainland = japan.islands
    .filter((i) => ['hokuriku', 'koshinetsu', 'tokai'].includes(i.id))
    .flatMap((i) => i.areas);
  expect(regionIds.filter((id) => travelGroup(id) === 'chubu').sort()).toEqual(
    [...mainland, 'niigata-enclave'].sort(),
  );
});

test('近畿は本編の2府4県と淡路島で、三重は東海に残る', async () => {
  const { regionIds, travelGroup } = await import('./regions');
  const { default: japan } = await import('../../content/world/japan.json');
  const mainland = japan.islands.find((island) => island.id === 'kinki')!.areas;
  expect(regionIds.filter((id) => travelGroup(id) === 'kinki').sort()).toEqual(
    [...mainland, 'hyogo-enclave'].sort(),
  );
  expect(travelGroup('mie')).toBe('chubu');
});

test('明石側と淡路島の両港で船に乗れ、島の原図・特産品・人形浄瑠璃を使う', async () => {
  const { fieldMap } = await import('./miniMap');
  const port = createField('hyogo', 'from_hyogo-enclave');
  expect(port.start).toEqual({ x: 40, z: 63 });
  expect(port.nearbyPlace(port.start)?.travel).toEqual({ region: 'hyogo-enclave', spawn: 'from_field' });
  const island = createField('hyogo-enclave', 'from_field');
  expect(island.start).toEqual({ x: 38, z: 7 });
  expect(island.nearbyPlace(island.start)?.travel).toEqual({ region: 'hyogo', spawn: 'from_hyogo-enclave' });
  expect(island.nearbyPlace({ x: 7, z: 51 })?.name).toContain('淡路人形浄瑠璃');
  expect(island.nearbyPlace({ x: 13, z: 46 })?.name).toContain('たまねぎ');
  expect(island.nearbyPlace({ x: 18, z: 22 })?.name).toContain('線香');
  const chart = fieldMap(island.start, island);
  expect(chart).toMatchObject({ id: 'hyogo-enclave', width: 45, height: 70, hero: [38.5, 7.5] });
  expect(chart.detail?.tiles).toBe(island.base.tiles);
});

test('全国47都道府県と原図の島マップ8枚が地方ごとに選べる', async () => {
  const { regionIds, travelGroup, travelGroups } = await import('./regions');
  const { default: japan } = await import('../../content/world/japan.json');
  const mainland = japan.islands.flatMap((island) => island.areas);
  expect(mainland).toHaveLength(47);
  expect(regionIds.filter((id) => !id.endsWith('-enclave')).sort()).toEqual([...mainland].sort());
  expect(regionIds.slice().sort()).toEqual(expected.map(([id]) => id).sort());
  expect(travelGroups).toEqual(['north', 'kanto', 'chubu', 'kinki', 'chugoku', 'shikoku', 'kyushu']);
  for (const [group, island, insets] of [
    ['chugoku', 'chugoku', ['shimane-enclave']],
    ['shikoku', 'shikoku', []],
    [
      'kyushu',
      'kyushu-okinawa',
      ['nagasaki-enclave', 'kumamoto-enclave', 'kagoshima-enclave', 'okinawa-enclave'],
    ],
  ] as const) {
    const source = japan.islands.find((i) => i.id === island)!;
    expect(regionIds.filter((id) => travelGroup(id) === group).sort()).toEqual(
      [...source.areas, ...insets].sort(),
    );
  }
});

test('本土と島、島どうしの全航路で原図の着岸地点を使う', async () => {
  const { regionIds, outdoorTarget } = await import('./regions');
  let ports = 0;
  for (const id of regionIds) {
    const world = createField(id);
    for (const dock of world.objects.filter((o) => o.type === 'transition')) {
      const prop = (key: string) => dock.properties?.find((p) => p.name === key)?.value;
      const target = outdoorTarget(prop('targetMap'));
      if (!target) continue;
      const spawn = String(prop('targetSpawn'));
      const tile = { x: dock.x / world.tileSize, z: dock.y / world.tileSize };
      expect(world.nearbyPlace(tile)?.travel, id + ' ' + dock.name).toMatchObject({ region: target, spawn });
      const dest = createField(target, spawn);
      const obj = dest.objects.find((o) => o.type === 'spawn' && o.name === spawn)!;
      expect(dest.start, target + ' ' + spawn).toEqual({
        x: obj.x / dest.tileSize,
        z: obj.y / dest.tileSize,
      });
      expect(dest.walkable(dest.start)).toBe(true);
      ports++;
    }
  }
  expect(ports).toBe(78);
});

test('全国の地形は海面から15段までで、縦横に段差が連続しない', () => {
  const prefectures = new Set<string>();
  let highest = 0;
  for (const id of regionIds) {
    const f = createField(id);
    let peak = 0,
      maxDelta = 0,
      water = 0,
      error = 0;
    for (let z = 0; z < f.fieldHeight; z++)
      for (let x = 0; x < f.fieldWidth; x++) {
        const y = f.relief(x, z);
        peak = Math.max(peak, y);
        error = Math.max(error, Math.abs(y / 0.5 - Math.round(y / 0.5)));
        if (f.tileAt(x, z) === 3) water = Math.max(water, y);
        for (const [dx, dz] of [
          [1, 0],
          [0, 1],
        ] as const) {
          if (x + dx >= f.fieldWidth || z + dz >= f.fieldHeight) continue;
          // Include authored stairs: an otherwise flat landing can dip at their boundary.
          if (
            x >= dx &&
            z >= dz &&
            f.height(x, z) < Math.min(f.height(x - dx, z - dz), f.height(x + dx, z + dz))
          ) {
            throw Error(id + ' 1マスのくぼみ ' + x + ',' + z);
          }
          const other = f.relief(x + dx, z + dz);
          if (y !== other && x >= dx && z >= dz) {
            if (f.relief(x - dx, z - dz) !== y) throw Error(id + ' ' + x + ',' + z);
          }
          maxDelta = Math.max(maxDelta, Math.abs(y - other));
          error = Math.max(error, Math.abs(f.relief(x + dx / 2, z + dz / 2) - (y + other) / 2));
        }
      }
    if (!id.includes('-')) {
      prefectures.add(id);
      expect(peak, id).toBeGreaterThan(0);
    }
    highest = Math.max(highest, peak);
    expect(water, id).toBe(0);
    expect(maxDelta, id).toBeLessThanOrEqual(0.50001);
    expect(error, id).toBeLessThan(1e-6);
  }
  expect(highest).toBe(15 * 0.5);
  expect(prefectures.size).toBe(47);
});
