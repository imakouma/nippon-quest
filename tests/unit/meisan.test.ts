import { readFileSync } from 'node:fs';
import { Color, Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { content } from './helpers';
import { partyFromGameState } from '../../src/core/battle/setup';
import { bagContext, equippedAppearance, putEquip } from '../../src/core/progression/bag';
import { equipItem } from '../../src/core/progression/inventory';
import { giveMeisan, isMeisanGear, meisanEarned } from '../../src/core/progression/meisan';
import { motifStamp } from '../../src/core/progression/route';
import { createNewGame } from '../../src/core/state/newGame';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';
import { HARU_APPEARANCE } from '../../src/shared/haruAppearance';
import { NQ48 } from '../../src/rendering/palette';

const fresh = () => createNewGame({ name: 'テスト', grade: 3 }, 1000);
const MELON = 'hokkaido-meisan-yubari-melon';

/** にほんちずの ★（public/worldmap.json と 同じ 数え方） */
const world = JSON.parse(readFileSync(new URL('../../public/worldmap.json', import.meta.url), 'utf8')) as {
  regions: { areas: { id: string; stamps: string[] }[] }[];
};
const stampsOf = (id: string) => world.regions.flatMap((r) => r.areas).find((a) => a.id === id)?.stamps ?? [];
const allStamps = (id: string) => stampsOf(id).map((m) => motifStamp(id, m));

describe('めいさんひんの そうび', () => {
  it('id の 県と areaOrigin が ちがう そうびは めいさんひんとして あつかわない', async () => {
    const c = await content();
    const melon = c.items.get(MELON)!;
    expect(isMeisanGear({ ...melon, areaOrigin: 'aomori' })).toBe(false);
  });

  it('県ごとの そうびで、能力補正と 着用部位が 決まっている', async () => {
    const c = await content();
    const gear = [...c.items.values()].filter(isMeisanGear);
    // 47 都道府県 1 つずつ
    expect(new Set(gear.map((g) => g.areaOrigin)).size).toBe(47);
    expect(gear).toHaveLength(47);
    for (const g of gear) {
      expect(c.areas.has(g.areaOrigin!), g.id).toBe(true);
      expect(g.id.startsWith(`${g.areaOrigin}-meisan-`), g.id).toBe(true);
      expect(Object.keys(g.stats ?? {}).length, g.id).toBeGreaterThan(0);
      expect(['head', 'chest', 'legs', 'feet'], g.id).toContain(g.kind);
    }
  });

  it('県の ★ が ぜんぶ そろうと もらえる（1 つ 足りないと もらえない・2 回は もらえない）', async () => {
    const c = await content();
    const gs = fresh();
    gs.dex.motifs = allStamps('hokkaido').slice(1);
    expect(meisanEarned(gs, c.items.values(), stampsOf)).toEqual([]);
    gs.dex.motifs = allStamps('hokkaido');
    const earned = meisanEarned(gs, c.items.values(), stampsOf);
    expect(earned.map((g) => g.id)).toEqual([MELON]);
    const got = giveMeisan(gs, earned[0]!);
    expect(got.inventory[MELON]).toBe(1);
    expect(got.dex.items).toContain(MELON);
    expect(giveMeisan(got, earned[0]!)).toBe(got);
    expect(giveMeisan(got, c.items.get('aomori-ringo')!)).toBe(got);
    expect(meisanEarned(got, c.items.values(), stampsOf)).toEqual([]);
    // そうびして バッグの 外に 無くても、もう もっている
    const worn = equipItem(got, c.items.get(MELON)!)!;
    expect(meisanEarned(worn, c.items.values(), stampsOf)).toEqual([]);
  });

  it('頭・体・足・くつを いっしょに そうびでき、HP も ぼうぎょも あがる', async () => {
    const c = await content();
    let gs = fresh();
    gs.progress.islandsCleared = ['tohoku'];
    const base = partyFromGameState(gs, c).hero.stats;
    const ids = [MELON, 'aomori-meisan-ringo', 'akita-meisan-magewappa', 'iwate-meisan-nanbu-tekki'];
    for (const id of ids) {
      gs = giveMeisan(gs, c.items.get(id)!);
      gs = putEquip(gs, c.items.get(id)!, bagContext(gs, c)).state;
    }
    const up = partyFromGameState(gs, c).hero.stats;
    const sum = (k: 'hp' | 'scienceDef') => ids.reduce((a, id) => a + (c.items.get(id)!.stats?.[k] ?? 0), 0);
    expect(up.hp).toBe(Math.round(base.hp + sum('hp')));
    expect(up.scienceDef).toBe(Math.round(base.scienceDef + sum('scienceDef')));
    const actor = createHaru(equippedAppearance(gs));
    for (const id of ids) expect(actor.root.getObjectByName(id), id).toBeInstanceOf(Mesh);
    actor.dispose();
  });

  it('47都道府県の装備が3Dで各部位に付き、配色はNQ-48の範囲に収まる', async () => {
    const c = await content();
    const palette = new Set(NQ48.map((hex) => new Color(hex).getHex()));
    const color = new Color();
    for (const { id, kind } of [...c.items.values()].filter(isMeisanGear)) {
      const actor = createHaru({ ...HARU_APPEARANCE, equipment: { [kind]: id } });
      const pieces = actor.root.getObjectsByProperty('name', id);
      expect(pieces, id).toHaveLength(kind === 'feet' ? 4 : kind === 'legs' ? 2 : 1);
      for (const part of pieces) {
        if (!(part instanceof Mesh)) throw Error(id);
        const tint = part.geometry.getAttribute('color');
        const colors = new Set<number>();
        for (let i = 0; i < tint.count; i++) colors.add(color.fromBufferAttribute(tint, i).getHex());
        expect(colors.size, id).toBeGreaterThan(0);
        expect(
          [...colors].filter((hex) => !palette.has(hex)),
          id,
        ).toEqual([]);
      }
      actor.dispose();
    }
  }, 30000);
});
