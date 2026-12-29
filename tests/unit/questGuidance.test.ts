import { describe, expect, it, vi } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { AOMORI_FINAL_BATTLE } from '../../src/scenes/overworld/aomoriChapter';
import { resolveQuestGuidance } from '../../src/scenes/overworld/questGuidance';
import { setDictionary } from '../../src/ui/i18n';
import { content } from './helpers';

const signs = ['aomori', 'iwate', 'miyagi', 'akita', 'yamagata', 'fukushima'];

describe('quest guidance', () => {
  it('points to the map when a regional boss becomes available', async () => {
    const c = await content();
    const game = createNewGame({ name: 'ハル', grade: 1 }, 1);
    game.progress.counters['story.prologue'] = 1;
    game.progress.areaSigns = signs;
    setDictionary({ field: { questDirection: { islandBoss: 'おしろ' } } });
    const result = resolveQuestGuidance({
      game,
      content: c,
      area: c.areas.get('aomori'),
      active: true,
      kind: 'field',
      region: 'nebuta',
      bosses: new Map(),
      gates: new Map(),
      blocked: new Set(),
      transitions: new Map(),
      locked: () => false,
      areaBoss: null,
      links: [],
      player: [1, 1],
      width: 10,
    });
    expect(result).toEqual({ direction: 'map', label: 'おしろ' });
  });
});

it('えらんだ ぬしの位置へ案内し、場所のない依頼は方向を出さない', async () => {
  const c = await content();
  const area = c.areas.get('aomori')!;
  const game = createNewGame({ name: 'ハル', grade: 1 }, 1);
  game.progress.counters['story.prologue'] = 1;
  const input = {
    game,
    content: c,
    area,
    active: true,
    kind: 'field' as const,
    region: 'nebuta',
    bosses: new Map([[23, { regionId: 'nebuta', boss: { tile: 23 } }]]),
    gates: new Map(),
    blocked: new Set<number>(),
    transitions: new Map(),
    locked: () => false,
    areaBoss: null,
    links: [],
    player: [1, 2] as [number, number],
    width: 10,
  };
  setDictionary({ field: { questDirection: { regionBoss: 'ぬしへ' } } });
  expect(
    resolveQuestGuidance({ ...input, tracked: { areaId: area.id, id: 'region-boss:3:2' } }),
  ).toMatchObject({ direction: 'right', label: 'ぬしへ' });
  const dungeonTracking = {
    ...input,
    tracked: { areaId: area.id, id: 'area-dungeon' },
    transitions: new Map([[20, { map: area.mapKeys!.dungeon! }]]),
  };
  expect(resolveQuestGuidance({ ...dungeonTracking, locked: () => true })).toMatchObject({
    target: [3, 2],
  });
  expect(resolveQuestGuidance(dungeonTracking)).toMatchObject({ target: [0, 2] });
  const exits = new Map([
    [20, { map: area.mapKeys!.dungeon! }],
    [0, { map: area.mapKeys!.dungeon! }],
    [30, { map: area.mapKeys!.dungeon! }],
  ]);
  const entries = exits[Symbol.iterator]();
  const readEntry = vi.spyOn(entries, 'next');
  vi.spyOn(exits, Symbol.iterator).mockReturnValueOnce(entries);
  expect(
    resolveQuestGuidance({ ...dungeonTracking, transitions: exits, locked: (tile) => tile === 20 }),
  ).toMatchObject({ target: [0, 0] });
  expect(readEntry).toHaveBeenCalledTimes(2);

  const multipleBosses = new Map([
    [23, { regionId: 'nebuta', boss: { tile: 23 } }],
    [20, { regionId: 'nebuta', boss: { tile: 20 } }],
  ]);
  const getBoss = vi.spyOn(multipleBosses, 'get');
  const allBosses = vi.spyOn(multipleBosses, 'values');
  expect(
    resolveQuestGuidance({
      ...input,
      bosses: multipleBosses,
      tracked: { areaId: area.id, id: 'region-boss:0:2' },
    }),
  ).toMatchObject({ direction: 'left', label: 'ぬしへ' });
  expect(getBoss).toHaveBeenCalledExactlyOnceWith(20);
  expect(allBosses).not.toHaveBeenCalled();
  getBoss.mockRestore();
  allBosses.mockRestore();
  expect(
    resolveQuestGuidance({
      ...input,
      bosses: multipleBosses,
      tracked: { areaId: 'iwate', id: 'region-boss:0:2' },
    }),
  ).toMatchObject({ direction: 'right', label: 'ぬしへ' });
  const distantBosses = new Map([[55, { regionId: 'sannai', boss: { tile: 55 } }]]);
  const gates = new Map([[22, { tile: 22, between: ['nebuta', 'sannai'] as [string, string] }]]);
  expect(
    resolveQuestGuidance({
      ...input,
      bosses: distantBosses,
      gates,
      tracked: { areaId: area.id, id: 'region-boss:5:5' },
    }),
  ).toMatchObject({ direction: 'right', label: 'ぬしへ' });
  expect(
    resolveQuestGuidance({
      ...input,
      bosses: distantBosses,
      gates,
      blocked: new Set([22]),
      tracked: { areaId: area.id, id: 'region-boss:5:5' },
    }),
  ).toMatchObject({ direction: 'none', label: 'ぬしへ' });
  game.progress.eventsDone.push(`regionboss.${area.id}.nebuta`);
  const defeated = resolveQuestGuidance({
    ...input,
    kind: 'town',
    tracked: { areaId: area.id, id: 'region-boss:3:2', regionId: 'nebuta' },
  });
  expect(defeated?.label).not.toBe('ぬしへ');
  game.progress.eventsDone.pop();
  game.progress.missions[area.missions[0]!.id] = { status: 'accepted', progress: 0 };
  expect(
    resolveQuestGuidance({ ...input, tracked: { areaId: area.id, id: area.missions[0]!.id } }),
  ).toMatchObject({ direction: 'none', label: area.missions[0]!.title });
  game.progress.counters['defeat:aomori-ringoron'] = 3;
  setDictionary({ field: { journalReport: '町でほうこく', questDirection: { regionBoss: 'ぬしへ' } } });
  const tracked = { areaId: area.id, id: area.missions[0]!.id };
  const transitions = new Map([[31, { map: area.mapKeys!.town }]]);
  expect(resolveQuestGuidance({ ...input, tracked, transitions })).toMatchObject({
    direction: 'down',
    label: '町でほうこく',
  });
  expect(resolveQuestGuidance({ ...input, tracked, transitions, kind: 'town' })).toMatchObject({
    direction: 'none',
    label: '町でほうこく',
  });
  game.progress.missions[area.missions[0]!.id]!.status = 'done';
  expect(resolveQuestGuidance({ ...input, tracked, transitions })).toMatchObject({
    direction: 'right',
    label: 'ぬしへ',
  });

  const town = { ...input, kind: 'town' as const };
  game.progress.counters['story.aomori.izumiko'] = 1;
  game.progress.eventsDone.push(AOMORI_FINAL_BATTLE);
  setDictionary({ field: { aomoriRoute: { guideSquare: '広場へ' } } });
  expect(resolveQuestGuidance({ ...town, tracked })).toMatchObject({ label: '広場へ' });
  game.progress.missions[area.missions[0]!.id]!.status = 'accepted';
  delete game.progress.counters['defeat:aomori-ringoron'];
  expect(resolveQuestGuidance({ ...town, tracked })).toMatchObject({ label: area.missions[0]!.title });
  expect(resolveQuestGuidance({ ...town, tracked: { ...tracked, areaId: 'iwate' } })).toMatchObject({
    label: '広場へ',
  });
});

it('リク戦後の目標を草むら、命名、再戦、りんご園、岩木川の小橋の順に切り替える', async () => {
  const c = await content();
  const game = createNewGame({ name: 'ハル', grade: 1 }, 1);
  Object.assign(game.progress.counters, {
    'story.prologue': 1,
    'story.aomori.izumiko': 1,
    'story.aomori.riku': 1,
  });
  setDictionary({
    field: {
      hirosakiBridge: { guide: '小橋へ', sign: '看板をしらべる' },
      nishimeya: { guideWood: '木工小屋へ', woodSign: '小屋を調べる', guideLantern: '灯りの台へ' },
      shirakamiForest: { guide: 'ブナ林へ', sign: 'ブナ林の看板', bossGuide: 'ブナタイジュへ' },
      aomoriTowada: {
        viaHirosaki: '弘前を通って十和田湖へ',
        gate: '十和田湖への関所へ',
        hirosaki: '高い道から弘前へ',
      },
      hirosakiSakura: { guide: '桜守へ', sign: '模型台をしらべる' },
      aomoriRoute: {
        guideGrass: '草むら',
        guideName: '命名',
        guideRematch: '再戦',
        guideOrchard: 'りんご園',
      },
    },
  });
  const input = {
    game,
    content: c,
    area: c.areas.get('aomori'),
    active: true,
    kind: 'field' as const,
    region: 'sannai',
    bosses: new Map(),
    gates: new Map([[22, { tile: 22, between: ['sannai', 'hirosaki'] as [string, string] }]]),
    blocked: new Set<number>(),
    transitions: new Map(),
    locked: () => false,
    areaBoss: null,
    links: [],
    player: [1, 1] as [number, number],
    width: 10,
    aomoriMusubiGrass: 13,
    aomoriOrchard: 42,
    aomoriBridge: 33,
    aomoriSakura: 44,
  };
  expect(resolveQuestGuidance(input)).toMatchObject({ label: '草むら', target: [3, 1] });
  expect(resolveQuestGuidance({ ...input, aomoriNaming: true })).toEqual({
    label: '命名',
    direction: 'none',
  });
  game.progress.eventsDone.push('story.aomori.musubi');
  expect(resolveQuestGuidance(input)).toMatchObject({ label: '再戦', target: [2, 2] });
  game.progress.counters['story.aomori.riku'] = 2;
  expect(resolveQuestGuidance(input)).toMatchObject({ label: 'りんご園', target: [2, 4] });
  game.progress.eventsDone.push('story.aomori.9');
  expect(resolveQuestGuidance(input)).toMatchObject({ label: '小橋へ', target: [3, 3], forceArrow: true });
  expect(resolveQuestGuidance({ ...input, player: [3, 3] })).toMatchObject({
    label: '看板をしらべる',
    direction: 'none',
  });
  game.progress.eventsDone.push('story.aomori.11');
  expect(resolveQuestGuidance(input)).toMatchObject({ label: '桜守へ', target: [4, 4], forceArrow: true });
  game.progress.eventsDone.push('story.aomori.32');
  expect(resolveQuestGuidance(input)?.label).not.toBe('桜守へ');
  game.progress.eventsDone.push('regionboss.aomori.hirosaki');
  const westGate = { tile: 72, between: ['hirosaki', 'shirakami'] as [string, string] };
  const nishimeya = {
    ...input,
    region: 'hirosaki',
    gates: new Map([[72, westGate]]),
    aomoriWoodshop: 83,
    aomoriLantern: 95,
    aomoriForest: 96,
  };
  expect(resolveQuestGuidance(nishimeya)).toMatchObject({ label: '木工小屋へ', target: [2, 7] });
  nishimeya.region = 'shirakami';
  expect(resolveQuestGuidance(nishimeya)).toMatchObject({ label: '木工小屋へ', target: [3, 8] });
  game.progress.eventsDone.push('story.aomori.28');
  expect(resolveQuestGuidance(nishimeya)).toMatchObject({ label: '灯りの台へ', target: [5, 9] });
  game.progress.eventsDone.push('story.aomori.13');
  expect(resolveQuestGuidance(nishimeya)).toMatchObject({
    label: 'ブナ林へ',
    target: [6, 9],
    forceArrow: true,
  });
  game.progress.eventsDone.push('story.aomori.30');
  expect(
    resolveQuestGuidance({
      ...nishimeya,
      bosses: new Map([[94, { regionId: 'shirakami', boss: { tile: 94 } }]]),
    }),
  ).toMatchObject({ label: 'ブナタイジュへ', target: [4, 9] });
  const towadaGate = { tile: 55, between: ['hirosaki', 'towada'] as [string, string] };
  const gates = new Map([
    [72, westGate],
    [55, towadaGate],
  ]);
  game.progress.eventsDone.push('regionboss.aomori.shirakami');
  expect(resolveQuestGuidance({ ...nishimeya, gates })).toMatchObject({
    label: '弘前を通って十和田湖へ',
    target: [2, 7],
    forceArrow: true,
  });
  expect(
    resolveQuestGuidance({
      ...nishimeya,
      gates,
      player: [2, 7],
      regionAt: (x, y) => (x === 3 && y === 7 ? 'hirosaki' : null),
      passable: () => true,
    }),
  ).toMatchObject({
    label: '弘前を通って十和田湖へ',
    target: [3, 7],
    forceArrow: true,
  });
  expect(resolveQuestGuidance({ ...nishimeya, gates, region: 'hirosaki' })).toMatchObject({
    label: '十和田湖への関所へ',
    target: [5, 5],
    forceArrow: true,
  });
  game.progress.eventsDone = game.progress.eventsDone.filter((id) => id !== 'regionboss.aomori.hirosaki');
  expect(resolveQuestGuidance({ ...nishimeya, gates })).toMatchObject({
    label: '高い道から弘前へ',
    target: [2, 7],
  });
  const lookout = { ...nishimeya, region: 'towada', aomoriTowadaLookout: 83 };
  expect(resolveQuestGuidance(lookout)).toMatchObject({ target: [3, 8], forceArrow: true });
  expect(resolveQuestGuidance({ ...lookout, player: [3, 8] })).toMatchObject({ direction: 'none' });
  game.progress.eventsDone.push('story.aomori.40');
  const himemasu = { ...lookout, aomoriTowadaHimemasu: 84 };
  expect(resolveQuestGuidance(himemasu)).toMatchObject({ target: [4, 8], forceArrow: true });
  expect(resolveQuestGuidance({ ...himemasu, player: [4, 8] })).toMatchObject({ direction: 'none' });
  game.progress.eventsDone.push('story.aomori.41');
  const legend = { ...himemasu, aomoriTowadaLegend: 94, player: [4, 8] as [number, number] };
  expect(resolveQuestGuidance(legend)).toMatchObject({ target: [4, 9], direction: 'down', forceArrow: true });
  game.progress.eventsDone.push('story.aomori.42');
  const shore = {
    ...legend,
    player: [4, 9] as [number, number],
    bosses: new Map([[92, { regionId: 'towada', boss: { tile: 92 } }]]),
  };
  expect(resolveQuestGuidance(shore)).toMatchObject({ target: [2, 9], direction: 'left', forceArrow: true });
  const toOirase = {
    ...shore,
    aomoriNenokuchi: 65,
    gates: new Map([[66, { tile: 66, between: ['towada', 'oirase'] as [string, string] }]]),
  };
  game.progress.eventsDone.push('regionboss.aomori.towada');
  expect(resolveQuestGuidance(toOirase)).toMatchObject({ target: [5, 6], forceArrow: true });
  game.progress.eventsDone.push('story.aomori.47');
  expect(resolveQuestGuidance(toOirase)).toMatchObject({ target: [6, 6], forceArrow: true });
  const choshi = { ...toOirase, region: 'oirase', aomoriChoshiFalls: 61, bosses: new Map() };
  expect(resolveQuestGuidance(choshi)).toMatchObject({ target: [1, 6], forceArrow: true });
  expect(resolveQuestGuidance({ ...choshi, player: [1, 6] })).toMatchObject({ direction: 'none' });
  game.progress.eventsDone.push('story.aomori.49');
  const moss = { ...choshi, aomoriMossLog: 82 };
  expect(resolveQuestGuidance(moss)).toMatchObject({ target: [2, 8], forceArrow: true });
  expect(resolveQuestGuidance({ ...moss, player: [2, 8] })).toMatchObject({ direction: 'none' });
  game.progress.eventsDone.push('story.aomori.50');
  expect(resolveQuestGuidance(moss)?.target).toBeUndefined();
});
