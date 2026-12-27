import { bagContext, battleRosterUids, moveBagThing, toggleBagMonster } from '../../src/core/progression/bag';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createNewGame } from '../../src/core/state/newGame';
import { motifStamp } from '../../src/core/progression/route';
import { chooseStoryCompanion } from '../../src/core/progression/storyCompanion';
import { barberRows, buildMenuView, itemStatText, menuTabs } from '../../src/scenes/overworld/menuEntries';
import { menuParty } from '../../src/scenes/overworld/menuParty';
import { shopItemLines } from '../../src/scenes/overworld/townMenuViews';
import {
  clampBagVitals,
  heroStats,
  levelProgressLine,
  storedBagThings,
  usableStoredBagThings,
} from '../../src/scenes/overworld/bagItems';
import { applyBattleResult, type BattleSummary } from '../../src/core/progression/battleResult';
import { setDictionary, type I18nDict } from '../../src/ui/i18n';
import { content } from './helpers';
import { itemIconUrl } from '../../src/rendering/itemIcons';

vi.mock('../../src/rendering/itemIcons', () => ({ itemIconUrl: vi.fn(() => 'item-icon') }));

vi.mock('../../src/rendering/menuArt', () => ({ monsterMenuArtUrl: () => 'monster-icon' }));

const game = () => chooseStoryCompanion(createNewGame({ name: 'ハル', grade: 3 }, 1_000), 'iwate-kagurabi');

beforeAll(() => {
  const dictionary = JSON.parse(
    readFileSync(new URL('../../content/i18n/ja.json', import.meta.url), 'utf8'),
  ) as I18nDict;
  setDictionary(dictionary);
});

describe('フィールドメニューの表示モデル', () => {
  it('HP欄はバッグ内の仲間を表示し、戦闘用編成には控えも残る', async () => {
    const c = await content();
    const active = game();
    const uid = active.party.owned[0]!.uid;
    const ctx = bagContext(active, c);
    const members = (state: typeof active) => menuParty(state, c, () => 'hero').map(({ id }) => id);

    expect(members(active)).toContain(uid);
    const reserve = toggleBagMonster(active, uid, ctx).state;
    expect(members(reserve)).not.toContain(uid);
    expect(battleRosterUids(reserve)).toContain(uid);
    const restored = toggleBagMonster(reserve, uid, ctx).state;
    expect(members(restored)).toEqual(members(active));
  });

  it('HP欄は控えの種族を参照せず、手持ちの表示を保つ', async () => {
    const c = await content();
    const state = game();
    const lead = state.party.owned[0]!;
    lead.nickname = 'ひのこ';
    const expected = menuParty(state, c, () => 'hero');
    for (let i = 0; i < 6; i++) {
      const uid = `reserve-${i}`;
      state.party.owned.push({ uid, monsterId: 'aomori-nebutan', level: 1, levelCap: 10, xp: 0 });
      state.party.reserve.push(uid);
    }
    const monsters = new Map(c.monsters);
    const lookup = vi.spyOn(monsters, 'get');
    expect(menuParty(state, { ...c, monsters }, () => 'hero')).toEqual(expected);
    expect(lookup.mock.calls.filter(([id]) => id === 'aomori-nebutan')).toHaveLength(0);
  });

  it.each([
    ['roadmap', 0],
    ['monsters', 0],
    ['specialties', 0],
    ['bag', 1],
    ['equip', 1],
  ] as const)('メニューの%sで必要な回数だけ主人公の能力値を計算する', async (tab, count) => {
    const c = await content();
    const state = game();
    const getStats = vi.fn(() => heroStats(state, c));
    const view = buildMenuView({
      content: c,
      game: state,
      tab,
      getStats,
      revealAll: false,
      heroArt: () => 'hero',
      monsterArt: () => 'monster',
    });
    expect(getStats).toHaveBeenCalledTimes(count);
    if (count) expect(view.summary).toContain(String(heroStats(state, c).hp));
  });

  it('最大HPを上げる仲間を離した後は現在HPを新しい上限に合わせる', async () => {
    const c = await content();
    const adjacent = game();
    const monster = adjacent.party.owned[0]!;
    monster.monsterId = 'aomori-ringoron';
    const key = `mon:${monster.uid}`;
    adjacent.party.bagPlacements[key] = { x: 1, y: 0, rotated: false };
    adjacent.player.hp = heroStats(adjacent, c).hp;
    const moved = moveBagThing(adjacent, key, { x: 0, y: 0 }, bagContext(adjacent, c))!;
    const max = heroStats(moved, c).hp;
    expect(moved.player.hp).toBeGreaterThan(max);
    const updated = clampBagVitals(moved, c);
    expect(updated.player.hp).toBe(max);
    expect(moved.player.hp).toBe(adjacent.player.hp);
    expect(clampBagVitals(updated, c)).toBe(updated);
  });

  it('主人公と仲間の次レベルまでの経験値を表示できる', () => {
    expect(levelProgressLine([0, 15, 50], 1, 5)).toContain('あと 10');
    expect(levelProgressLine([0, 15, 50], 3, 50)).toContain('さいこう');
  });

  it('店の武器には購入前に装備部位と性能を表示する', async () => {
    const c = await content();
    const weapon = c.items.get('common-dou-no-ken')!;
    const lines = shopItemLines(weapon, 0, true).join(' ');
    expect(lines).toContain('ぶき');
    expect(lines).toMatch(/こうげき\+\d+/);
    expect(lines).toContain('もっている：0こ');
  });

  it('武器が持たない能力を undefined として表示しない', async () => {
    const c = await content();
    const weapon = c.items.get('common-renshu-no-bou')!;
    const text = itemStatText(weapon);

    expect(text).toContain('理系[りけい]こうげき+1');
    expect(text).toContain('文系[ぶんけい]攻撃[こうげき]+1');
    expect(text).not.toContain('undefined');
  });

  it('バッグをフィールドメニューの入口として表示する', () => {
    expect(menuTabs(0).map((entry) => entry.key)).toContain('party');
    expect(menuTabs(0).map((entry) => entry.key)).not.toContain('look');
  });

  it('技とおたからはメニューの5番目と6番目に表示する', () => {
    expect(menuTabs(0).map((entry) => entry.key)).toEqual([
      'roadmap',
      'mistakes',
      'monsters',
      'party',
      'skills',
      'specialties',
    ]);
  });

  it('東北クリア前に戦闘で拾った装備も持ち物一覧へ表示する', async () => {
    const c = await content();
    const state = game();
    const summary: BattleSummary = {
      outcome: 'victory',
      enemyRefId: 'aomori-ringoron',
      enemyLevel: 1,
      heroHp: 20,
      heroMp: 5,
      heroMaxHp: 24,
      heroMaxMp: 6,
      xp: 0,
      gold: 0,
      drops: ['aomori-ringo-no-yoroi'],
      items: {},
      recruitAccepted: false,
      perfectBySubject: {},
    };
    const { state: next } = applyBattleResult(state, summary, c.settings);
    expect(next.inventory['aomori-ringo-no-yoroi']).toBe(1);
    expect(storedBagThings(next, c)).toContainEqual(
      expect.objectContaining({ key: 'inv:aomori-ringo-no-yoroi', inBag: false }),
    );
  });

  it('道具と装備の一覧と詳細で取得済みのアイコンを共有する', async () => {
    const c = await content();
    const state = game();
    state.inventory = { 'aomori-ringo': 1, 'aomori-ringo-no-yoroi': 1, 'learning-fragment': 1 };
    vi.mocked(itemIconUrl).mockClear();

    const rows = storedBagThings(state, c);

    expect(rows).toHaveLength(3);
    expect(rows.map(({ icon, art }) => [icon, art])).toEqual(
      Array.from({ length: 3 }, () => ['item-icon', 'item-icon']),
    );
    expect(itemIconUrl).toHaveBeenCalledTimes(3);
  });

  it('バッグの使用可否は道具の定義を一度ずつ取得して判定する', async () => {
    const c = await content();
    const state = game();
    const apple = 'aomori-ringo';
    const material = [...c.items.values()].find((item) => item.kind === 'material')!.id;
    const items = new Map(c.items);
    const get = vi.spyOn(items, 'get');
    state.inventory = { [apple]: 2, 'common-musubi-dama': 0, 'aomori-ringo-no-yoroi': 0, [material]: 1 };
    state.party.bagItems = [apple];
    const max = { hp: state.player.hp, mp: state.player.mp };
    const rows = () => usableStoredBagThings(state, { ...c, items }, max);

    expect(rows()).toEqual([
      expect.objectContaining({ key: `item:${apple}`, usable: false, action: 'pack', inBag: true }),
      expect.objectContaining({ key: `item:${material}`, usable: false }),
    ]);
    expect(get.mock.calls.map(([id]) => id)).toEqual([apple, material]);

    state.player.hp -= 1;
    expect(rows()[0]).toMatchObject({ key: `item:${apple}`, usable: true });
  });

  it('仲間のモンスターだけを発見済みとして図鑑へ出す', async () => {
    const c = await content();
    const view = buildMenuView({
      content: c,
      game: game(),
      tab: 'monsters',
      getStats: vi.fn(),
      revealAll: false,
      heroArt: () => 'hero',
      monsterArt: (monster) => `monster:${monster.id}`,
    });
    expect(view.entries.find((entry) => entry.key === 'iwate-kagurabi')).toMatchObject({
      known: true,
    });
    expect(view.entries.some((entry) => !entry.known)).toBe(true);
    expect(new Set(view.entries.map((entry) => entry.group))).toEqual(
      new Set(['hokkaido', 'tohoku', 'kanto', 'chubu', 'kinki', 'chugoku', 'shikoku', 'kyushu-okinawa']),
    );
    expect(view.entries.find((entry) => entry.key === 'iwate-kagurabi')).toMatchObject({ group: 'tohoku' });
    const known = view.entries.find((entry) => entry.key === 'iwate-kagurabi')!;
    expect(known.monsterRecord?.facts.map(({ value }) => value)).toEqual([
      c.areas.get('iwate')!.name,
      '48 cm',
      '9.5 kg',
      `Lv${c.monsters.get('iwate-kagurabi')!.initialLevelCap}`,
      'Lv100',
    ]);
    expect(known.monsterRecord?.family).toEqual([
      'iwate-kagurabi',
      'iwate-kagurabi-stage-2',
      'iwate-kagurabi-stage-3',
    ]);
    expect(view.entries.slice(0, 9).map(({ key, right }) => [key, right])).toEqual([
      ['iwate-kagurabi', 'No.001'],
      ['iwate-kagurabi-stage-2', 'No.002'],
      ['iwate-kagurabi-stage-3', 'No.003'],
      ['iwate-izumiko', 'No.004'],
      ['iwate-izumiko-stage-2', 'No.005'],
      ['iwate-izumiko-stage-3', 'No.006'],
      ['iwate-kodamaru', 'No.007'],
      ['iwate-kodamaru-stage-2', 'No.008'],
      ['iwate-kodamaru-stage-3', 'No.009'],
    ]);
    const stage2 = view.entries.find((entry) => entry.key === 'iwate-kagurabi-stage-2')!;
    expect(stage2.known).toBe(false);
    expect(Number(stage2.right?.slice(3))).toBe(Number(known.right?.slice(3)) + 1);
    expect(stage2.monsterRecord?.facts.every(({ value }) => value === '？')).toBe(true);
  });

  it('図鑑にバッグ内で使うマスの形を渡す', async () => {
    const c = await content();
    const monsterArt = vi.fn((monster: { id: string }) => `monster:${monster.id}`);
    const view = buildMenuView({
      content: c,
      game: game(),
      tab: 'monsters',
      getStats: vi.fn(),
      revealAll: true,
      heroArt: () => 'hero',
      monsterArt,
    });
    expect(monsterArt).not.toHaveBeenCalled();
    expect(view.entries.find((entry) => entry.key === 'aomori-nebutan')?.getIcon?.()).toBe(
      'monster:aomori-nebutan',
    );
    expect(monsterArt).toHaveBeenCalledOnce();
    expect(view.entries.find((entry) => entry.key === 'aomori-nebutan')?.bagSize).toEqual({ w: 1, h: 1 });
    expect(view.entries.find((entry) => entry.key === 'aomori-nebuta-musha')?.bagSize).toEqual({
      w: 2,
      h: 1,
    });
    expect(view.entries.find((entry) => entry.key === 'aomori-nebuta-taisho')?.bagSize).toEqual({
      w: 3,
      h: 1,
    });
    expect(view.entries.find((entry) => entry.key === 'tohoku-boss-rokufuyu')?.bagSize).toEqual({
      w: 2,
      h: 2,
    });
  });

  it('お宝図鑑に県ごとの進みと効果を表示する', async () => {
    const c = await content();
    const gs = game();
    gs.dex.motifs.push(motifStamp('aomori', 'ringo'));
    const view = buildMenuView({
      content: c,
      game: gs,
      tab: 'specialties',
      getStats: vi.fn(),
      revealAll: false,
      heroArt: () => 'hero',
      monsterArt: (monster) => `monster:${monster.id}`,
    });

    expect(view.summary).toBeUndefined();
    expect(view.entries.find((entry) => entry.key === 'aomori-ringo')).toMatchObject({
      group: 'aomori',
      treasureSet: {
        title: '青森[あおもり]の 実[みの]り',
        activation: '25％発動[はつどう]',
        effect: '全能力[ぜんのうりょく]が ＋1.25％アップ！',
      },
    });
  });

  it('床屋の7項目に新規開始と同じ選択肢があり、現在値は各1件だけ', () => {
    const rows = barberRows(game(), (look) => `${look.hair}-${look.skin}-${look.cloth}`, 30);
    const counts = { hair: 8, hairStyle: 4, eyes: 3, eyeColor: 8, faceShape: 3, skin: 7, cloth: 10 };
    expect(rows).toHaveLength(43);
    for (const [part, count] of Object.entries(counts)) {
      const options = rows.filter((entry) => entry.key.startsWith(`look:${part}:`));
      expect(options).toHaveLength(count);
      expect(options.filter((entry) => entry.tag)).toHaveLength(1);
    }
    expect(rows.filter((entry) => entry.action?.ok).length).toBeGreaterThan(0);
  });
});
