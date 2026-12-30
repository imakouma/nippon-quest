import { describe, expect, it } from 'vitest';
import { content } from './helpers';
import { heroFromGameState, partyFromGameState } from '../../src/core/battle/setup';
import { bagContext, putEquip, toggleBattleItem } from '../../src/core/progression/bag';
import { canUse, equipItem, unequip, useItem } from '../../src/core/progression/inventory';
import { createNewGame } from '../../src/core/state/newGame';

const fresh = () => createNewGame({ name: 'テスト', grade: 3 }, 1000);

describe('バッグ・そうび', () => {
  it('りんごは HP が へっているときだけ つかえて、1 つ へる', async () => {
    const c = await content();
    const herb = c.items.get('aomori-ringo')!;
    const gs = fresh();
    gs.inventory['aomori-ringo'] = 3;
    expect(canUse(gs, herb, { hp: 24, mp: 6 })).toBe(false);
    const hurt = { ...gs, player: { ...gs.player, hp: 12 } };
    const r = useItem(hurt, herb, { hp: 24, mp: 6 })!;
    expect(r.state.player.hp).toBe(24);
    expect(r.healed).toBe(12);
    expect(r.state.inventory['aomori-ringo']).toBe(2);
  });

  it('マナのみずは MP が へっているときだけ つかえて、MP が かいふくする', async () => {
    const c = await content();
    const drink = c.items.get('common-mana-mizu')!;
    const gs = fresh();
    gs.inventory['common-mana-mizu'] = 2;
    // MP まんたんでは つかえない（HP の どうぐと おなじ）
    expect(canUse(gs, drink, { hp: 60, mp: 6 })).toBe(false);
    expect(useItem(gs, drink, { hp: 60, mp: 6 })).toBeNull();

    const drained = { ...gs, player: { ...gs.player, mp: 1 } };
    const r = useItem(drained, drink, { hp: 60, mp: 6 })!;
    expect(r.state.player.mp).toBe(6); // 最大MPで 止まる
    expect(r.mpRestored).toBe(5);
    expect(r.healed).toBe(0);
    expect(r.state.inventory['common-mana-mizu']).toBe(1);
  });

  it('技MPの記録が多いセーブでもマナのしずくで回復できる', async () => {
    const drink = (await content()).items.get('common-mana-shizuku')!;
    const gs = fresh();
    gs.inventory[drink.id] = 1;
    const skillMp: Record<string, number> = {};
    for (let i = 0; i < 150_000; i++) skillMp[`sk-${i.toString(36)}`] = 0;
    gs.player.skillMp = skillMp;

    const result = useItem(gs, drink, { hp: gs.player.hp, mp: gs.player.mp })!;
    expect(result.mpRestored).toBe(10);
    expect(result.state.player.skillMp?.['sk-0']).toBe(10);
    expect(result.state.inventory[drink.id]).toBe(0);
    expect(skillMp['sk-0']).toBe(0);
  });

  it('マナエリクサーは MP が ぜんぶ かいふくする', async () => {
    const c = await content();
    const elixir = c.items.get('common-mana-elixir')!;
    const gs = fresh();
    gs.inventory['common-mana-elixir'] = 1;
    const drained = { ...gs, player: { ...gs.player, mp: 0 } };
    const r = useItem(drained, elixir, { hp: 60, mp: 30 })!;
    expect(r.state.player.mp).toBe(30);
    expect(r.mpRestored).toBe(30);
  });

  it('バッグに入れた消耗品だけをバトルへ持ち込む', async () => {
    const c = await content();
    const apple = c.items.get('aomori-ringo')!;
    const gs = fresh();
    gs.inventory[apple.id] = 3;

    expect(partyFromGameState(gs, c).items).toEqual({});
    const packed = toggleBattleItem(gs, apple);
    expect(packed.party.bagItems).toEqual([apple.id]);
    expect(partyFromGameState(packed, c).items).toEqual({ [apple.id]: 3 });

    const unpacked = toggleBattleItem(packed, apple);
    expect(unpacked.party.bagItems).toEqual([]);
    expect(partyFromGameState(unpacked, c).items).toEqual({});
  });

  it('そうびすると ステータスが あがり、前の そうびは バッグに もどる', async () => {
    const c = await content();
    const sword = c.items.get('common-dou-no-ken')!;
    let gs = fresh();
    gs.progress.islandsCleared = ['tohoku'];
    gs.inventory[sword.id] = 1;
    const before = partyFromGameState(gs, c).hero.stats.scienceAtk;
    gs = putEquip(gs, sword, bagContext(gs, c)).state;
    expect(gs.player.equipment.weapon).toBe(sword.id);
    expect(gs.inventory[sword.id]).toBe(0);
    const equippedStats = partyFromGameState(gs, c).hero.stats;
    expect(equippedStats.scienceAtk).toBe(before + 3);
    for (const [stat, value] of Object.entries(equippedStats))
      expect(Number.isInteger(value), `${stat}: ${value}`).toBe(true);
    expect(equipItem(gs, sword)).toBeNull(); // もう バッグに ない
    const off = unequip(gs, 'weapon')!;
    expect(off.player.equipment.weapon).toBeUndefined();
    expect(off.inventory[sword.id]).toBe(1);
  });

  it('全10地方に武器2本ずつ。20通りの整数補正と属性が戦闘に反映され、外すと戻る', async () => {
    const c = await content();
    const weapons = [...c.items.values()].filter((item) => item.kind === 'weapon');
    expect(weapons).toHaveLength(20);
    const profiles = new Set<string>();
    for (const island of c.world.islands) {
      const pair = weapons.filter((item) => island.areas.includes(item.areaOrigin!));
      expect(pair, island.id).toHaveLength(2);
      expect(pair[0]!.element).not.toBe(pair[1]!.element);
    }
    const game = fresh();
    game.progress.islandsCleared.push('tohoku');
    const base = heroFromGameState(game, c);
    for (const weapon of weapons) {
      const stats = weapon.stats!;
      expect(stats.scienceAtk, weapon.id).toBeGreaterThan(0);
      expect(stats.humanitiesAtk, weapon.id).toBeGreaterThan(0);
      expect(Math.max(stats.scienceAtk!, stats.humanitiesAtk!), weapon.id).toBeLessThanOrEqual(9);
      expect(stats.scienceAtk! + stats.humanitiesAtk!, weapon.id).toBeLessThanOrEqual(13);
      const expected = { ...base.stats };
      for (const stat of Object.keys(expected) as (keyof typeof expected)[]) {
        const value = stats[stat] ?? 0;
        expect(Number.isInteger(value), weapon.id).toBe(true);
        expected[stat] += value;
      }
      profiles.add(JSON.stringify(expected));
      const owned = { ...game, inventory: { [weapon.id]: 1 } };
      const worn = putEquip(owned, weapon, bagContext(owned, c)).state;
      const hero = heroFromGameState(worn, c);
      expect(hero.stats, weapon.id).toEqual(expected);
      expect(hero.element, weapon.id).toBe(weapon.element ?? 'none');
      expect(heroFromGameState(unequip(worn, 'weapon')!, c).stats).toEqual(base.stats);
    }
    expect(profiles.size).toBe(weapons.length);
  });

  it('そうびでない どうぐは そうびできない', async () => {
    const c = await content();
    const gs = fresh();
    gs.inventory['aomori-ringo'] = 1;
    expect(equipItem(gs, c.items.get('aomori-ringo')!)).toBeNull();
    expect(unequip(gs, 'head')).toBeNull();
  });

  it('前の装備をバッグへ戻せないときは交換せず、装備を失わない', async () => {
    const c = await content();
    const old = c.items.get('common-renshu-no-bou')!;
    const next = c.items.get('common-dou-no-ken')!;
    const gs = fresh();
    gs.player.equipment.weapon = old.id;
    gs.inventory[old.id] = Number.MAX_SAFE_INTEGER;
    gs.inventory[next.id] = 1;

    expect(equipItem(gs, next)).toBeNull();
    expect(gs.player.equipment.weapon).toBe(old.id);
    expect(gs.inventory[old.id]).toBe(Number.MAX_SAFE_INTEGER);
    expect(gs.inventory[next.id]).toBe(1);
  });

  it('装備をバッグへ戻せないときは解除せず、装備を失わない', async () => {
    const c = await content();
    const sword = c.items.get('common-renshu-no-bou')!;
    const gs = fresh();
    gs.player.equipment.weapon = sword.id;
    gs.inventory[sword.id] = Number.MAX_SAFE_INTEGER;

    expect(unequip(gs, 'weapon')).toBeNull();
    expect(gs.player.equipment.weapon).toBe(sword.id);
    expect(gs.inventory[sword.id]).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('装備中と同じ品を選び直しても所持数は変わらない', async () => {
    const c = await content();
    const sword = c.items.get('common-renshu-no-bou')!;
    const gs = fresh();
    gs.player.equipment.weapon = sword.id;
    gs.inventory[sword.id] = Number.MAX_SAFE_INTEGER;

    const equipped = equipItem(gs, sword)!;

    expect(equipped.player.equipment.weapon).toBe(sword.id);
    expect(equipped.inventory[sword.id]).toBe(Number.MAX_SAFE_INTEGER);
  });
});
