import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { ContentIndex } from '../../src/core/content/loader';
import { partyFromGameState } from '../../src/core/battle/setup';
import {
  activeEquipment,
  adjacencyBonus,
  bagContext,
  bagDimensions,
  bagMonsterUids,
  bagUsage,
  battleRosterUids,
  canPlace,
  evolveRoom,
  firstFreePosition,
  MAX_COMPANIONS,
  monsterSize,
  moveBagThing,
  putEquip,
  reserveMonsterUids,
  stowNewMonster,
  toggleBagMonster,
} from '../../src/core/progression/bag';
import { innRest } from '../../src/core/progression/town';
import { createNewGame } from '../../src/core/state/newGame';
import { chooseStoryCompanion } from '../../src/core/progression/storyCompanion';
import type { GameState } from '../../src/core/state/schema';
import { bagCells } from '../../src/ui/field/bagLayout';
import { growBagThing, levelCapBagView } from '../../src/scenes/overworld/bagItems';
import { LEARNING_FRAGMENT_ID } from '../../src/core/progression/learningRewards';
import { TRIAL_CORE_ID } from '../../src/core/progression/eventReward';
import { setDictionary, type I18nDict } from '../../src/ui/i18n';
import { content } from './helpers';
import { adjacencyBonusText } from '../../src/scenes/overworld/menuEntries';
import { stripRuby } from '../../src/ui/ruby';

let c: ContentIndex;
beforeAll(async () => {
  c = await content();
  setDictionary(
    JSON.parse(readFileSync(new URL('../../content/i18n/ja.json', import.meta.url), 'utf8')) as I18nDict,
  );
});
const fresh = () => chooseStoryCompanion(createNewGame({ name: 'テスト', grade: 3 }, 1000), 'iwate-kagurabi');
const own = (s: GameState, uid: string, monsterId = 'aomori-ringoron') => {
  s.party.owned.push({ uid, monsterId, level: 1, levelCap: 10, xp: 0 });
  return s;
};

it('自動配置では候補マス間で占有マスの走査を共有する', () => {
  const game = createNewGame({ name: 'テスト', grade: 1 });
  const positions = Array.from({ length: 9 }, (_, index) => ({
    x: index % 3,
    y: Math.floor(index / 3),
    rotated: false,
  }));
  game.party.bagPlacements = { hero: positions[0]! };
  for (let index = 1; index < 8; index++) {
    const uid = `resident-${index}`;
    own(game, uid);
    game.party.bagPlacements[`mon:${uid}`] = positions[index]!;
  }
  own(game, 'candidate');
  let scans = 0;
  game.party.bagPlacements = new Proxy(game.party.bagPlacements, {
    ownKeys(target) {
      scans += 1;
      return Reflect.ownKeys(target);
    },
  });
  const context = bagContext(game, c);
  const key = 'mon:candidate';
  expect(positions.find((pos) => canPlace(game, key, pos, context))).toEqual(positions[8]);
  expect(scans).toBe(9);
  scans = 0;
  expect(firstFreePosition(game, key, context)).toEqual(positions[8]);
  expect(scans).toBe(1);
});

describe('バッグのレベル上限表示と育成', () => {
  it('現在上限・最終上限・次の解放・素材・保留XPをまとめて表示する', () => {
    const game = fresh();
    game.player.level = 10;
    game.player.levelCap = 10;
    game.player.xp = c.xp.hero[14]!;
    game.inventory[LEARNING_FRAGMENT_ID] = 3;
    game.inventory[TRIAL_CORE_ID] = 1;

    const view = levelCapBagView(
      game,
      { kind: 'hero', level: 10, levelCap: 10, xp: game.player.xp },
      c.xp.hero,
      c.settings.levelCaps,
    );

    expect(view.canUnlock).toBe(true);
    expect(view.lines.join('\n')).toContain('Lv10 / じょうげん 10');
    expect(view.lines.join('\n')).toContain('さいご 200');
    expect(view.lines.join('\n')).toContain('つぎ 20');
    expect(view.lines.join('\n')).toContain('3/3');
    expect(view.lines.join('\n')).toContain('1/1');
    expect(view.lines.join('\n')).toContain('XP');
  });

  it('選択中の個体を育成し、同じキーと結果文を返す', () => {
    const game = fresh();
    const monster = game.party.owned[0]!;
    monster.level = 10;
    monster.levelCap = 10;
    monster.xp = c.xp.monster[19]!;
    game.inventory[LEARNING_FRAGMENT_ID] = 3;
    game.inventory[TRIAL_CORE_ID] = 1;

    const result = growBagThing(game, `mon:${monster.uid}`, monster.nickname ?? 'カグラビ', c, 200);

    expect(result).toMatchObject({ success: true, focusKey: `mon:${monster.uid}` });
    expect(result.state.party.owned[0]).toMatchObject({ level: 20, levelCap: 20 });
    expect(result.message).toContain('10 → 20');
  });
});

describe('2Dバッグ', () => {
  it('3x3から始まり、東北クリアで4x3へ広がる', () => {
    const s = fresh();
    expect(bagDimensions(s)).toEqual({ w: 3, h: 3 });
    s.progress.islandsCleared = ['tohoku'];
    expect(bagDimensions(s)).toEqual({ w: 4, h: 3 });
    s.progress.islandsCleared = ['tohoku', 'hokkaido'];
    expect(bagDimensions(s)).toEqual({ w: 4, h: 3 });
    s.progress.islandsCleared = ['a', 'b', 'c', 'd'];
    expect(bagDimensions(s)).toEqual({ w: 4, h: 3 });
  });

  it('主人公と物語で選んだ相棒がグリッドに入り、空きは2マス', () => {
    const s = fresh();
    expect(s.party.bagPlacements.hero).toMatchObject({ x: 1, y: 1 });
    expect(s.party.bagPlacements['mon:story-companion']).toMatchObject({ x: 1, y: 0 });
    expect(bagUsage(s, bagContext(s, c))).toMatchObject({ used: 2, capacity: 9, free: 7 });
  });

  it('壊れたセーブの重複UIDを戦闘メンバーへ二重登録しない', () => {
    const s = fresh();
    own(s, 'second');
    own(s, 'reserve');
    s.party.team.push('second', 'second');
    s.party.bagPlacements['mon:second'] = { x: 0, y: 0, rotated: false };
    s.party.reserve.push('reserve', 'reserve');

    expect(bagMonsterUids(s)).toEqual(['story-companion', 'second']);
    expect(reserveMonsterUids(s)).toEqual(['reserve']);
    expect(battleRosterUids(s)).toEqual(['story-companion', 'second', 'reserve']);
  });

  it('ドラッグ相当の移動は衝突と境界を検査する', () => {
    const s = fresh();
    const ctx = bagContext(s, c);
    expect(moveBagThing(s, 'mon:story-companion', { x: 1, y: 1 }, ctx)).toBeNull();
    const moved = moveBagThing(s, 'mon:story-companion', { x: 0, y: 0 }, ctx, 2_000)!;
    expect(moved.party.bagPlacements['mon:story-companion']).toMatchObject({ x: 0, y: 0 });
    expect(moved.updatedAt).toBe(2_000);
  });

  it('不正座標・存在しないキー・未配置の仲間を注入しない', () => {
    const s = fresh();
    own(s, 'outside');
    const ctx = bagContext(s, c);

    expect(moveBagThing(s, 'mon:story-companion', { x: Number.NaN, y: 1 }, ctx)).toBeNull();
    expect(moveBagThing(s, 'mon:story-companion', { x: 0.5, y: 1 }, ctx)).toBeNull();
    expect(moveBagThing(s, 'eq:not-a-slot', { x: 0, y: 1 }, ctx)).toBeNull();
    expect(moveBagThing(s, 'mon:outside', { x: 0, y: 1 }, ctx)).toBeNull();
    expect(s.party.bagPlacements).toEqual({
      hero: { x: 1, y: 1, rotated: false },
      'mon:story-companion': { x: 1, y: 0, rotated: false },
    });
  });

  it('通常キャラは進化段階ぶんのマス、ボスは2x2を使う', () => {
    expect(monsterSize('aomori-nebutan', c.monsters)).toEqual({ w: 1, h: 1 });
    expect(monsterSize('aomori-nebuta-musha', c.monsters)).toEqual({ w: 2, h: 1 });
    expect(monsterSize('aomori-nebuta-taisho', c.monsters)).toEqual({ w: 3, h: 1 });
    expect(monsterSize('tohoku-boss-rokufuyu', c.monsters)).toEqual({ w: 2, h: 2 });
  });

  it('バッグ内の進化後サイズが境界や他の仲間と重なる場合は進化できない', () => {
    const s = fresh();
    own(s, 'evolving', 'aomori-nebutan');
    s.party.team.push('evolving');
    s.party.bagPlacements['mon:evolving'] = { x: 2, y: 2, rotated: false };

    const clone = vi.spyOn(globalThis, 'structuredClone');
    try {
      expect(evolveRoom(s, 'evolving', bagContext(s, c))).toEqual({ extra: 1, ok: false });
      expect(clone).not.toHaveBeenCalled();
    } finally {
      clone.mockRestore();
    }
    s.party.bagPlacements['mon:evolving'] = { x: 0, y: 2, rotated: false };
    expect(evolveRoom(s, 'evolving', bagContext(s, c))).toEqual({ extra: 1, ok: true });
    s.party.bagPlacements['mon:evolving'] = { x: 0, y: 1, rotated: false };
    expect(evolveRoom(s, 'evolving', bagContext(s, c))).toEqual({ extra: 1, ok: false });
    s.party.bagPlacements['mon:evolving'] = { x: 0, y: 1, rotated: true };
    expect(evolveRoom(s, 'evolving', bagContext(s, c))).toEqual({ extra: 1, ok: true });
    expect(s.party.owned.find((monster) => monster.uid === 'evolving')?.monsterId).toBe('aomori-nebutan');
  });

  it('合計マス数が容量内でも、重なりや枠外配置を不正として検出する', () => {
    const s = fresh();
    own(s, 'wide', 'aomori-nebuta-musha');
    s.party.team.push('wide');
    s.party.bagPlacements['mon:wide'] = { x: 0, y: 0, rotated: false };
    expect(bagUsage(s, bagContext(s, c))).toMatchObject({ used: 4, capacity: 9, over: true });

    s.party.bagPlacements['mon:wide'] = { x: 2, y: 2, rotated: false };
    expect(bagUsage(s, bagContext(s, c)).over).toBe(true);
  });
});

describe('バッグ内と控え', () => {
  it('バッグから出すと控えになり、戦闘ロスターには残る', () => {
    const s = fresh();
    const out = toggleBagMonster(s, 'story-companion', bagContext(s, c));
    expect(out.result).toBe('removed');
    expect(bagMonsterUids(out.state)).toEqual([]);
    expect(reserveMonsterUids(out.state)).toEqual(['story-companion']);
    expect(battleRosterUids(out.state)).toEqual(['story-companion']);
    expect(partyFromGameState(out.state, c).monsters.map((m) => m.id)).toEqual(['story-companion']);
  });

  it('主人公を含め最大8体（仲間7体）まで編成する', () => {
    let s = fresh();
    s = toggleBagMonster(s, 'story-companion', bagContext(s, c)).state;
    for (let i = 1; i <= MAX_COMPANIONS; i++) {
      own(s, `m${i}`);
      const stowed = stowNewMonster(s, `m${i}`, bagContext(s, c));
      s = stowed.state;
    }
    expect(battleRosterUids(s)).toHaveLength(MAX_COMPANIONS);
    own(s, 'extra');
    expect(stowNewMonster(s, 'extra', bagContext(s, c)).inBag).toBe(false);
    expect(battleRosterUids(s)).toHaveLength(MAX_COMPANIONS);
  });

  it('バッグが満杯で新しい仲間を控えへ送ったときも更新日時を進める', () => {
    const s = fresh();
    s.party.bagPlacements.hero = { x: 0, y: 0, rotated: false };
    s.party.bagPlacements['mon:story-companion'] = { x: 1, y: 0, rotated: false };
    own(s, 'boss', 'tohoku-boss-rokufuyu');
    s.party.team.push('boss');
    s.party.bagPlacements['mon:boss'] = { x: 0, y: 1, rotated: false };
    for (let y = 0; y < 3; y++) {
      own(s, `right-${y}`);
      s.party.team.push(`right-${y}`);
      s.party.bagPlacements[`mon:right-${y}`] = { x: 2, y, rotated: false };
    }
    own(s, 'new-reserve');

    const stowed = stowNewMonster(s, 'new-reserve', bagContext(s, c), s.updatedAt + 1);

    expect(stowed.state.party.reserve).toContain('new-reserve');
    expect(stowed.state.updatedAt).toBeGreaterThan(s.updatedAt);
  });

  it('同じ仲間の再収納は配置を変えず、存在しないUIDを控えへ追加しない', () => {
    const s = fresh();
    const same = stowNewMonster(s, 'story-companion', bagContext(s, c));
    expect(same.state).toBe(s);
    expect(same.inBag).toBe(true);
    expect(same.state.party.team).toEqual(['story-companion']);

    const missing = stowNewMonster(s, 'missing', bagContext(s, c));
    expect(missing.state).toBe(s);
    expect(missing.inBag).toBe(false);
    expect(missing.state.party.reserve).not.toContain('missing');
  });
});

describe('装備・隣接効果・描画セル', () => {
  it('装備は空きセルへ入り、バッグを1マス使う', () => {
    const s = fresh();
    s.progress.islandsCleared = ['tohoku'];
    const weapon = [...c.items.values()].find((i) => i.kind === 'weapon')!;
    s.inventory[weapon.id] = 1;
    const result = putEquip(s, weapon, bagContext(s, c));
    expect(result.result).toBe('added');
    expect(result.state.party.bagPlacements['eq:weapon']).toBeDefined();
    expect(bagUsage(result.state, bagContext(result.state, c)).used).toBe(3);
  });

  it('東北クリア前は装備できず、解放後はどの配置マスでも効果が出る', () => {
    const s = fresh();
    const weapon = [...c.items.values()].find((i) => i.kind === 'weapon' && i.id !== 'common-renshu-no-bou')!;
    s.inventory[weapon.id] = 1;
    expect(putEquip(s, weapon, bagContext(s, c)).result).toBe('none');
    s.progress.islandsCleared = ['tohoku'];
    const placed = putEquip(s, weapon, bagContext(s, c));
    expect(placed.state.party.bagPlacements['eq:weapon']).toMatchObject({ x: 0, y: 0 });
    expect(activeEquipment(placed.state).weapon).toBe(weapon.id);
    const moved = moveBagThing(placed.state, 'eq:weapon', { x: 0, y: 2 }, bagContext(placed.state, c));
    expect(moved?.party.bagPlacements['eq:weapon']).toMatchObject({ x: 0, y: 2 });
    expect(activeEquipment(moved!).weapon).toBe(weapon.id);
    expect(partyFromGameState(moved!, c).hero.stats).toEqual(partyFromGameState(placed.state, c).hero.stats);
  });

  it('序盤もれんしゅうのぼうを任意の空きマスへ装備できる', () => {
    const s = fresh();
    const beforeAtk = partyFromGameState(s, c).hero.stats.scienceAtk;
    const starter = c.items.get('common-renshu-no-bou')!;
    const placed = putEquip(s, starter, bagContext(s, c));
    expect(placed.result).toBe('added');
    expect(placed.state.party.bagPlacements['eq:weapon']).toMatchObject({ x: 0, y: 0 });
    expect(activeEquipment(placed.state).weapon).toBe(starter.id);
    expect(partyFromGameState(placed.state, c).hero.stats.scienceAtk).toBe(beforeAtk + 1);
  });

  it('指定位置へ装備し、不正な場所への配置では持ち物を消費しない', () => {
    const s = fresh();
    const starter = c.items.get('common-renshu-no-bou')!;
    const placed = putEquip(s, starter, bagContext(s, c), 2000, { x: 0, y: 2 });
    expect(placed.result).toBe('added');
    expect(placed.state.party.bagPlacements['eq:weapon']).toMatchObject({ x: 0, y: 2 });
    expect(activeEquipment(placed.state).weapon).toBe(starter.id);
    for (const position of [
      { x: 1, y: 1 },
      { x: -1, y: 0 },
      { x: 3, y: 0 },
    ]) {
      const failed = putEquip(s, starter, bagContext(s, c), 2000, position);
      expect(failed.result).toBe('full');
      expect(failed.state).toBe(s);
    }
  });

  it('装備交換は元の配置を保ち、指定位置ならそこへ交換できる', () => {
    const s = fresh();
    s.progress.islandsCleared = ['tohoku'];
    const starter = c.items.get('common-renshu-no-bou')!;
    const weapon = [...c.items.values()].find((i) => i.kind === 'weapon' && i.id !== starter.id)!;
    s.inventory[weapon.id] = 1;
    const placed = putEquip(s, starter, bagContext(s, c), 2000, { x: 0, y: 2 }).state;
    const swapped = putEquip(placed, weapon, bagContext(placed, c));
    expect(swapped.result).toBe('swapped');
    expect(swapped.state.party.bagPlacements['eq:weapon']).toMatchObject({ x: 0, y: 2 });
    expect(swapped.state.inventory[starter.id]).toBe(s.inventory[starter.id]);
    const moved = putEquip(placed, weapon, bagContext(placed, c), 2001, { x: 2, y: 2 });
    expect(moved.state.party.bagPlacements['eq:weapon']).toMatchObject({ x: 2, y: 2 });
  });

  it('主人公に隣接した仲間が属性に応じた5%支援を与える', () => {
    const s = fresh();
    const bonus = adjacencyBonus(s, bagContext(s, c), s.player.baseStats);
    expect(bonus.labels).toHaveLength(1);
    expect(Object.values(bonus.stats).some((v) => (v ?? 0) > 0)).toBe(true);
    expect(stripRuby(adjacencyBonusText(bonus.labels[0]!))).toContain('理系こうげき');
    expect(stripRuby(adjacencyBonusText(bonus.labels[0]!))).not.toContain('SCIENCEATK');
  });

  it('宿で回復したHPを仲間の隣接支援込みで戦闘へ持ち越す', () => {
    const state = chooseStoryCompanion(createNewGame({ name: 'テスト', grade: 3 }), 'iwate-kodamaru');
    const max = partyFromGameState(state, c).hero.stats;
    const rested = innRest(state, max, { map: 'aomori', x: 1, y: 1 }).state;

    expect(partyFromGameState(rested, c).hero.hp).toBe(max.hp);
    rested.player.hp = max.hp - 1;
    expect(partyFromGameState(rested, c).hero.hp).toBe(max.hp - 1);
  });

  it('隣接支援の各能力名をゲーム内の日本語で表示する', () => {
    for (const [stat, label] of [
      ['hp', 'HP'],
      ['scienceAtk', '理系こうげき'],
      ['humanitiesAtk', '文系攻撃'],
      ['scienceDef', '理系ぼうぎょ'],
      ['humanitiesDef', '文系ぼうぎょ'],
      ['spd', 'すばやさ'],
      ['wis', 'かしこさ'],
    ] as const) {
      expect(stripRuby(adjacencyBonusText({ name: 'なかま', stat }))).toBe(`なかま → ${label} +5%`);
    }
  });

  it('複数マスの仲間は、占有セルのどれかが主人公に隣接すれば支援する', () => {
    const s = fresh();
    s.party.team = [];
    s.party.activeUid = null;
    delete s.party.bagPlacements['mon:story-companion'];
    own(s, 'wide', 'aomori-nebuta-musha');
    s.party.team = ['wide'];
    s.party.activeUid = 'wide';
    s.party.bagPlacements['mon:wide'] = { x: 0, y: 0, rotated: false };

    const bonus = adjacencyBonus(s, bagContext(s, c), s.player.baseStats);

    expect(bonus.labels).toHaveLength(1);
    expect(Object.values(bonus.stats).some((v) => (v ?? 0) > 0)).toBe(true);
  });

  it('2Dセルは配置物と空きセルを返す', () => {
    const cells = bagCells(
      [
        { key: 'hero', x: 0, y: 0, w: 1, h: 1 },
        { key: 'boss', x: 1, y: 0, w: 2, h: 2 },
      ],
      3,
      2,
    );
    expect(cells.filter((x) => x.kind === 'item')).toHaveLength(2);
    expect(cells.filter((x) => x.kind === 'empty')).toEqual([{ kind: 'empty', x: 0, y: 1 }]);
  });
});

it('仲間を追加するときに指定したマスを使い、無効なマスでは編成を変えない', () => {
  const game = own(fresh(), 'drop-target');
  const ctx = bagContext(game, c);
  const result = toggleBagMonster(game, 'drop-target', ctx, 2000, { x: 2, y: 2 });
  expect(result.result).toBe('added');
  expect(result.state.party.bagPlacements['mon:drop-target']).toMatchObject({ x: 2, y: 2 });
  const blocked = toggleBagMonster(game, 'drop-target', ctx, 2000, { x: 1, y: 1 });
  expect(blocked.result).toBe('full');
  expect(blocked.state).toBe(game);
});
