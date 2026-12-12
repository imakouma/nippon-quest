import { describe, expect, it, vi } from 'vitest';
import { battleMonstersWithSpecialtyDrops } from '../../src/scenes/battle/specialtyRewards';
import { content } from './helpers';
import { specialtiesOf, specialtyIndex, withSpecialtyDrops } from '../../src/core/progression/specialty';

describe('特産品のドロップ', () => {
  it('県の特産品は food・craft の motif で、<県>-<motif id> のどうぐがあるもの', async () => {
    const c = await content();
    const list = specialtiesOf(c.areas.get('aomori')!, c.items);
    expect(list.length).toBeGreaterThan(0);
    for (const s of list) {
      expect(['food', 'craft']).toContain(s.motif.kind);
      expect(s.item.id).toBe(`aomori-${s.motif.id}`);
    }
  });

  it('モンスターは その県の特産品を 合わせて rate の確率で落とす（もとのドロップは残す・二重にしない）', async () => {
    const c = await content();
    const rate = c.settings.specialtyDropRate;
    const mons = withSpecialtyDrops(c.monsters, c.areas, c.items, rate);
    const before = c.monsters.get('aomori-ringoron')!;
    const after = mons.get('aomori-ringoron')!;
    // もとのドロップ（りんご 40% など）は そのまま
    for (const d of before.drops) expect(after.drops).toContainEqual(d);
    const ids = after.drops.map((d) => d.itemId);
    expect(new Set(ids).size).toBe(ids.length);
    const added = after.drops.filter((d) => !before.drops.some((b) => b.itemId === d.itemId));
    expect(added.length).toBeGreaterThan(0);
    for (const d of added) expect(d.itemId.startsWith('aomori-')).toBe(true);
    const noAddedDrop = added.reduce((probability, drop) => probability * (1 - drop.rate), 1);
    expect(1 - noAddedDrop).toBeCloseTo(rate, 10);
    // 元の Map は書き換えない
    expect(c.monsters.get('aomori-ringoron')!.drops).toEqual(before.drops);
  });

  it('同じ県に複数のモンスターがいても特産品一覧を一度だけ作る', async () => {
    const c = await content();
    const items = new Map(c.items);
    const getItem = vi.spyOn(items, 'get');
    const populatedAreas = new Set([...c.monsters.values()].map((monster) => monster.area));
    const expectedLookups = [...populatedAreas].reduce((total, areaId) => {
      const area = c.areas.get(areaId);
      return total + (area?.motifs.filter(({ kind }) => kind === 'food' || kind === 'craft').length ?? 0);
    }, 0);

    withSpecialtyDrops(c.monsters, c.areas, items, c.settings.specialtyDropRate);

    expect(expectedLookups).toBeGreaterThan(0);
    expect(getItem).toHaveBeenCalledTimes(expectedLookups);
  });

  it('連戦では特産品ドロップ表を再利用し、別コンテンツでは作り直す', async () => {
    const c = await content();
    const monsters = new Map(c.monsters);
    const scan = vi.spyOn(monsters, Symbol.iterator);
    const firstContent = { ...c, monsters };
    const firstTable = battleMonstersWithSpecialtyDrops(firstContent);
    expect(scan).toHaveBeenCalledTimes(1);
    expect(battleMonstersWithSpecialtyDrops(firstContent)).toBe(firstTable);
    expect(scan).toHaveBeenCalledTimes(1);

    const changed = { ...firstContent, settings: { ...c.settings, specialtyDropRate: 0 } };
    const nextTable = battleMonstersWithSpecialtyDrops(changed);
    expect(scan).toHaveBeenCalledTimes(2);
    expect(nextTable.get('aomori-ringoron')).toBe(monsters.get('aomori-ringoron'));
    expect(firstTable.get('aomori-ringoron')).not.toBe(monsters.get('aomori-ringoron'));
  });

  it('ドロップした どうぐが 特産品なら、説明（motif の blurb）が引ける', async () => {
    const c = await content();
    const idx = specialtyIndex(c.areas, c.items);
    const s = idx.get('aomori-ringo')!;
    expect(s.motif.id).toBe('ringo');
    expect(s.motif.blurb.length).toBeGreaterThan(0);
    expect(idx.has('common-tetsu')).toBe(false);
  });
});
