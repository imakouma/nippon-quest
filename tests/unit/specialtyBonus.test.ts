import { describe, expect, it, vi } from 'vitest';
import { partyFromGameState } from '../../src/core/battle/setup';
import {
  SPECIALTY_AREA_BONUS_RATE,
  specialtyIndex,
  specialtyTreasureBonus,
  specialtyTreasureGain,
} from '../../src/core/progression/specialty';
import { motifStamp } from '../../src/core/progression/route';
import { createNewGame } from '../../src/core/state/newGame';
import { content } from './helpers';
import { specialtyRewardViews } from '../../src/scenes/battle/specialtyRewards';

const fresh = () => createNewGame({ name: 'テスト', grade: 3 }, 1000);

describe('特産品の お宝ボーナス', () => {
  it('県の特産品を集めた割合だけ、永久ボーナスが育つ', async () => {
    const c = await content();
    const gs = fresh();
    const aomori = c.areas.get('aomori')!;
    const specialties = aomori.motifs.filter((motif) => motif.kind === 'food' || motif.kind === 'craft');

    gs.dex.motifs.push(motifStamp('aomori', specialties[0]!.id));
    const one = specialtyTreasureBonus(gs, c.areas, c.items);
    expect(one.found).toBe(1);
    expect(one.total).toBeGreaterThan(1);
    expect(one.byArea.get('aomori')).toMatchObject({ found: 1, total: specialties.length });
    expect(one.rate).toBeCloseTo(SPECIALTY_AREA_BONUS_RATE / specialties.length);

    gs.dex.motifs = specialties.map((motif) => motifStamp('aomori', motif.id));
    const complete = specialtyTreasureBonus(gs, c.areas, c.items);
    expect(complete.rate).toBeCloseTo(SPECIALTY_AREA_BONUS_RATE);
    expect(complete.completedAreas).toBe(1);
  });

  it('持ち物を使い切っても図鑑登録があれば効果は消えず、戦闘能力に反映される', async () => {
    const c = await content();
    const gs = fresh();
    const base = partyFromGameState(gs, c).hero.stats;

    gs.dex.items.push('aomori-ringo');
    gs.inventory['aomori-ringo'] = 0;
    const powered = partyFromGameState(gs, c).hero.stats;

    expect(powered.hp).toBeGreaterThan(base.hp);
    expect(powered.scienceAtk).toBeGreaterThan(base.scienceAtk);
    expect(powered.scienceDef).toBeGreaterThan(base.scienceDef);
    expect(specialtyTreasureBonus(gs, c.areas, c.items).found).toBe(1);
  });

  it('同じ特産品を何個持っていても重複して強くならない', async () => {
    const c = await content();
    const one = fresh();
    one.dex.items.push('aomori-ringo');
    one.inventory['aomori-ringo'] = 1;
    const many = structuredClone(one);
    many.inventory['aomori-ringo'] = 99;

    expect(specialtyTreasureBonus(one, c.areas, c.items).rate).toBe(
      specialtyTreasureBonus(many, c.areas, c.items).rate,
    );
  });

  it('初めて手に入れる特産品だけ、今回増える永久ボーナスを返す', async () => {
    const c = await content();
    const gs = fresh();
    const items = new Map(c.items);
    const get = vi.spyOn(items, 'get');
    const before = specialtyTreasureBonus(gs, c.areas, items);
    const fullScan = get.mock.calls.length;
    get.mockClear();
    const gain = specialtyTreasureGain(gs, 'aomori-ringo', c.areas, items);
    expect(get).toHaveBeenCalledTimes(fullScan);
    expect(gain!.totalRate).toBeCloseTo(before.rate + gain!.gainRate);

    expect(gain).toMatchObject({ areaId: 'aomori', found: 1, complete: false });
    expect(gain!.gainRate).toBeCloseTo(SPECIALTY_AREA_BONUS_RATE / gain!.total);
    expect(gain!.totalRate).toBeCloseTo(gain!.gainRate);

    gs.dex.items.push('aomori-ringo');
    expect(specialtyTreasureGain(gs, 'aomori-ringo', c.areas, c.items)).toBeNull();
  });

  it('県の最後の特産品ならコンプリートを返す', async () => {
    const c = await content();
    const gs = fresh();
    const aomori = c.areas.get('aomori')!;
    const itemIds = aomori.motifs
      .filter((motif) => motif.kind === 'food' || motif.kind === 'craft')
      .map((motif) => `aomori-${motif.id}`)
      .filter((id) => c.items.has(id));
    gs.dex.items.push(...itemIds.slice(0, -1));

    expect(specialtyTreasureGain(gs, itemIds.at(-1)!, c.areas, c.items)).toMatchObject({
      found: itemIds.length,
      total: itemIds.length,
      complete: true,
    });
  });
});

it('戦利品がなければ特産品の照会をしない', async () => {
  const c = await content();
  const items = new Map(c.items);
  const get = vi.spyOn(items, 'get');
  expect(specialtyRewardViews(fresh(), [], { areas: c.areas, items })).toEqual([]);
  expect(get).not.toHaveBeenCalled();
});

it('同じ県の特産品を順番に案内し、最後だけ達成表示を出す', async () => {
  const c = await content();
  const game = fresh();
  const drops = [...specialtyIndex(c.areas, c.items).keys()].filter((id) => id.startsWith('aomori-'));
  expect(drops.length).toBeGreaterThan(1);
  const rewards = specialtyRewardViews(game, [...drops, drops[0]!], c);
  expect(rewards.map(({ name }) => name)).toEqual(drops.map((id) => c.items.get(id)!.name));
  expect(rewards.every(({ powerText }) => Boolean(powerText))).toBe(true);
  expect(rewards.slice(0, -1).every(({ completeText }) => completeText === undefined)).toBe(true);
  expect(rewards.at(-1)?.completeText).toBeTruthy();
  expect(game.dex.items).toEqual([]);
});

it('通常の戦利品だけの連戦では特産品の定義を読み直さない', async () => {
  const c = await content();
  const items = new Map(c.items);
  const get = vi.spyOn(items, 'get');
  const game = fresh();
  const definitions = { areas: c.areas, items };

  expect(specialtyRewardViews(game, ['common-musubi-dama'], definitions)).toEqual([]);
  const initialReads = get.mock.calls.length;
  expect(initialReads).toBeGreaterThan(0);
  get.mockClear();

  expect(specialtyRewardViews(game, ['common-musubi-dama'], definitions)).toEqual([]);
  expect(get).not.toHaveBeenCalled();
  expect(specialtyRewardViews(game, ['common-musubi-dama'], { ...definitions })).toEqual([]);
  expect(get).toHaveBeenCalledTimes(initialReads);
});
