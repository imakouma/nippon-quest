import { KNOWLEDGE_TALISMAN_IDS, knowledgeTalismanSubject } from '../../src/shared/musubiDama';
import { bagContext, equippedAppearance, putEquip } from '../../src/core/progression/bag';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import ja from '../../content/i18n/ja.json';
import { setDictionary } from '../../src/ui/i18n';
import type { ContentIndex } from '../../src/core/content/loader';
import {
  acceptMission,
  buyItem,
  canCraft,
  completeMission,
  craft,
  evaluateDexClerk,
  INN_PRICE,
  innRest,
  knownRecipes,
  missionProgress,
  missionStatus,
  missionsFor,
  MP_DRINK_ITEM_IDS,
  sellItem,
  shopStock,
  villagerGift,
} from '../../src/core/progression/town';
import {
  developerInnQuarantined,
  developerVisitQuarantined,
  normalizeUnavailableDeveloperTravel,
} from '../../src/core/progression/developerTravel';
import { evolve } from '../../src/core/progression/evolution';
import { chooseStoryCompanion } from '../../src/core/progression/storyCompanion';
import { useItem } from '../../src/core/progression/inventory';
import { createNewGame } from '../../src/core/state/newGame';
import type { GameState } from '../../src/core/state/schema';
import { content } from './helpers';
import { shopRows, smithRows } from '../../src/scenes/overworld/townMenuViews';

vi.mock('../../src/rendering/itemIcons', () => ({ itemIconUrl: () => '' }));

let c: ContentIndex;
let gs: GameState;
const titles = {
  defeat: (m: string, n: number) => `${m}×${n}`,
  collect: (i: string, n: number) => `${i}×${n}`,
};

beforeAll(async () => {
  c = await content();
  setDictionary(ja);
});

const fresh = (): GameState => createNewGame({ name: 'テスト', grade: 3 }, 1000);

describe('おみせ・やどや・かじや', () => {
  it('東北以外の9地方は各県で地元の武器2本を重複なく購入・装備できる', () => {
    const sold = new Set<string>();
    for (const area of c.areas.values()) {
      const weapons = shopStock(area, c.items).filter(({ itemId }) => c.items.get(itemId)?.kind === 'weapon');
      if (area.island === 'tohoku') {
        expect(weapons.map((w) => w.itemId)).toEqual(area.id === 'aomori' ? ['common-renshu-no-bou'] : []);
        continue;
      }
      expect(weapons, area.id).toHaveLength(2);
      for (const entry of weapons) {
        const weapon = c.items.get(entry.itemId)!;
        expect(c.areas.get(weapon.areaOrigin!)?.island, weapon.id).toBe(area.island);
        expect(entry.price).toBe(weapon.price);
        sold.add(weapon.id);
        const game = fresh();
        game.progress.islandsCleared.push('tohoku');
        game.player.gold = entry.price;
        const bought = buyItem(game, entry)!;
        expect(bought.player.gold).toBe(0);
        const worn = putEquip(bought, weapon, bagContext(bought, c)).state;
        expect(equippedAppearance(worn).equipment.weapon).toBe(weapon.id);
        expect(
          shopStock({ ...area, shop: [entry] }, c.items).filter((e) => e.itemId === weapon.id),
        ).toHaveLength(1);
      }
    }
    expect(sold.size).toBe(18);
    expect(new Set([...sold].map((id) => c.items.get(id)?.element))).toEqual(
      new Set(c.elements.elements.filter((el) => el !== 'none')),
    );
  });

  it('津軽海峡でレシピを逃しても東北クリア後に大間のマグロを鍛冶で作れる', () => {
    const game = fresh();
    const recipes = () =>
      knownRecipes(c.recipes.values(), game).filter((r) => r.result.itemId === 'aomori-maguro-zutsuki');
    game.progress.eventsDone.push('aomori-ev-kaikyo');
    expect(recipes()).toHaveLength(0);
    game.progress.islandsCleared.push('tohoku');
    expect(recipes()).toHaveLength(1);
    const recipe = recipes()[0]!;
    const details = smithRows([recipe], c.items, game)[0]!;
    expect(details.lines.join(' ')).toContain('ミズ');
    expect(details.statRows?.map((row) => row.value)).toEqual(['+5', '+5', '+1']);
    expect(craft(game, recipe)).toBeNull();
    game.player.gold = recipe.gold;
    for (const m of recipe.materials) game.inventory[m.itemId] = m.n;
    expect(craft(game, recipe)?.inventory[recipe.result.itemId]).toBe(1);
    game.progress.unlockedRecipes.push(recipe.id);
    expect(recipes()).toHaveLength(1);
  });

  it('選んだ売買の品だけを表示する', () => {
    const game = { ...fresh(), inventory: { 'aomori-ringo': 1 } };
    const stock = shopStock(c.areas.get('aomori')!, c.items);
    const items = new Map(c.items);
    const get = vi.spyOn(items, 'get');
    const buy = shopRows(stock, items, game, 'buy');
    expect(get.mock.calls.map(([id]) => id)).toEqual(stock.map((entry) => entry.itemId));
    get.mockClear();
    const sell = shopRows(stock, items, game, 'sell');
    expect(get.mock.calls.map(([id]) => id)).toEqual(['aomori-ringo']);
    expect(buy.length).toBeGreaterThan(0);
    expect(buy.every((row) => !row.key.startsWith('sell:'))).toBe(true);
    expect(sell.map((row) => row.key)).toEqual(['sell:aomori-ringo']);
    expect(shopRows(stock, c.items, { ...game, inventory: {} }, 'sell')).toEqual([]);
  });
  it('おかねが足りても所持数が上限の品は買えないと表示する', () => {
    const game = fresh();
    const entry = { itemId: 'aomori-ringo', price: 1 };
    game.inventory[entry.itemId] = Number.MAX_SAFE_INTEGER;
    const row = shopRows([entry], c.items, game, 'buy')[0]!;
    expect(row.action?.ok).toBe(false);
    expect(row.lines).toContain('この どうぐは これいじょう もてないよ。');
    expect(row.lines).not.toContain('おかねが たりないよ…');
    expect(buyItem(game, entry)).toBeNull();

    game.inventory[entry.itemId] = Number.MAX_SAFE_INTEGER - 1;
    expect(shopRows([entry], c.items, game, 'buy')[0]?.action?.ok).toBe(true);
    expect(buyItem(game, entry)?.inventory[entry.itemId]).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('青森の おみせは content の品ぞろえ、無い県は その県の どうぐ', () => {
    expect(shopStock(c.areas.get('aomori')!, c.items).map((s) => s.itemId)).toContain('aomori-ringo');
    const akita = shopStock(c.areas.get('akita')!, c.items);
    expect(akita.length).toBeGreaterThan(0);
    expect(
      akita.every(
        (s) =>
          s.itemId.startsWith('akita-') ||
          ['common-musubi-dama', 'common-kizuna-musubi-dama', 'common-kiwami-musubi-dama'].includes(
            s.itemId,
          ) ||
          (MP_DRINK_ITEM_IDS as readonly string[]).includes(s.itemId) ||
          knowledgeTalismanSubject(s.itemId) !== undefined,
      ),
    ).toBe(true);
    expect(akita.every((s) => s.price > 0)).toBe(true);
  });

  it('青森の店では6教科すべての知識のふだを買える', () => {
    const stock = shopStock(c.areas.get('aomori')!, c.items);
    for (const itemId of Object.values(KNOWLEDGE_TALISMAN_IDS)) {
      const entry = stock.find((row) => row.itemId === itemId);
      expect(entry?.price).toBe(30);
      expect(buyItem(fresh(), entry!)?.inventory[itemId]).toBe(1);
      expect(c.items.get(itemId)?.use?.recruit).toBe(true);
    }
  });

  it('自動の品ぞろえは特産品が6個見つかったら残りを読まない', () => {
    const area = c.areas.get('hokkaido')!;
    expect(area.shop).toHaveLength(0);
    const items = new Map(c.items);
    const entries = [...items.values()];
    const local = entries.filter(
      (item) => item.areaOrigin === area.id && item.price && ['consumable', 'material'].includes(item.kind),
    );
    expect(local.length).toBeGreaterThan(6);
    const values = items.values();
    const next = vi.spyOn(values, 'next');
    vi.spyOn(items, 'values').mockReturnValueOnce(values);
    const stock = shopStock(area, items);

    expect(stock.slice(0, 6).map(({ itemId }) => itemId)).toEqual(local.slice(0, 6).map(({ id }) => id));
    expect(stock.map(({ itemId }) => itemId)).not.toContain(local[6]!.id);
    expect(stock.map(({ itemId }) => itemId)).toContain('common-musubi-dama');
    expect(next).toHaveBeenCalledTimes(entries.indexOf(local[5]!) + 1);
  });

  it('むすび玉は全ての町で、30Gの商品と1枠だけ並ぶ', () => {
    const item = c.items.get('common-musubi-dama');
    expect(item).toMatchObject({ kind: 'consumable', price: 30, use: { recruit: true } });
    expect(item && sellItem({ ...fresh(), inventory: { [item.id]: 1 } }, item)?.player.gold).toBe(115);
    for (const area of c.areas.values()) {
      const entries = shopStock(area, c.items).filter((entry) => entry.itemId === 'common-musubi-dama');
      expect(entries, area.id).toEqual([{ itemId: 'common-musubi-dama', price: 30 }]);
    }
  });

  it('MP かいふくの のみもの 4種は 全ての町で 1枠ずつ 並ぶ', () => {
    expect(c.items.get('common-mana-shizuku')).toMatchObject({
      kind: 'consumable',
      price: 10,
      use: { mp: 10 },
    });
    expect(c.items.get('common-mana-mizu')).toMatchObject({
      kind: 'consumable',
      price: 20,
      use: { mp: 20 },
    });
    expect(c.items.get('common-mana-drink')).toMatchObject({
      kind: 'consumable',
      price: 40,
      use: { mp: 40 },
    });
    expect(c.items.get('common-mana-elixir')).toMatchObject({
      kind: 'consumable',
      price: 100,
      use: { mp: 999 },
    });
    for (const area of c.areas.values()) {
      const stock = shopStock(area, c.items);
      for (const id of MP_DRINK_ITEM_IDS) {
        const entries = stock.filter((entry) => entry.itemId === id);
        expect(entries, `${area.id}:${id}`).toEqual([{ itemId: id, price: c.items.get(id)!.price }]);
      }
    }
  });

  it('青森の店でマナのしずくを買い、技のMPを回復できる', () => {
    const game = fresh();
    game.player.skillMp = { example: 0 };
    const stock = shopStock(c.areas.get('aomori')!, c.items);
    const id = 'common-mana-shizuku';
    const entry = stock.find((row) => row.itemId === id)!;
    const row = shopRows(stock, c.items, game, 'buy').find((item) => item.key === id);
    expect(row).toMatchObject({ name: 'マナのしずく', action: { ok: true } });
    const bought = buyItem(game, entry)!;
    expect(bought.player.gold).toBe(game.player.gold - 10);
    expect(bought.inventory[id]).toBe(1);
    const used = useItem(bought, c.items.get(id)!, { hp: game.player.hp, mp: game.player.mp })!;
    expect(used.state.player.skillMp?.example).toBe(10);
    expect(used.state.inventory[id]).toBe(0);
  });

  it('かうと おかねが へって どうぐが ふえる。たりなければ かえない', () => {
    gs = fresh();
    const next = buyItem(gs, { itemId: 'aomori-ringo', price: 15 }, 2)!;
    expect(next.player.gold).toBe(gs.player.gold - 30);
    expect(next.inventory['aomori-ringo']).toBe(2);
    expect(
      buyItem({ ...gs, player: { ...gs.player, gold: 5 } }, { itemId: 'aomori-ringo', price: 15 }),
    ).toBeNull();
  });

  it('0・負数・小数の購入数や不正価格で所持数とお金を壊さない', () => {
    gs = fresh();
    const entry = { itemId: 'aomori-ringo', price: 15 };
    expect(buyItem(gs, entry, 0)).toBeNull();
    expect(buyItem(gs, entry, -2)).toBeNull();
    expect(buyItem(gs, entry, 1.5)).toBeNull();
    expect(buyItem(gs, { ...entry, price: -15 }, 1)).toBeNull();
    expect(buyItem(gs, { ...entry, price: 1.5 }, 2)).toBeNull();
    expect(gs.inventory['aomori-ringo']).toBeUndefined();
  });

  it('購入後の所持数が安全整数を超える場合は購入しない', () => {
    gs = fresh();
    gs.inventory['aomori-ringo'] = Number.MAX_SAFE_INTEGER;

    expect(buyItem(gs, { itemId: 'aomori-ringo', price: 1 })).toBeNull();
    expect(gs.inventory['aomori-ringo']).toBe(Number.MAX_SAFE_INTEGER);
  });

  it('売ると所持品が減って定価の半額を受け取り、キーアイテムは売れない', () => {
    gs = fresh();
    gs.inventory['aomori-ringo'] = 2;
    const apple = c.items.get('aomori-ringo')!;
    const sold = sellItem(gs, apple, 1, 2_000)!;
    expect(sold.inventory[apple.id]).toBe(1);
    expect(sold.player.gold).toBe(gs.player.gold + Math.max(1, Math.floor(apple.price! / 2)));
    expect(sold.updatedAt).toBe(2_000);

    const keyItem = { ...apple, id: 'test-key', kind: 'key' as const };
    gs.inventory[keyItem.id] = 1;
    expect(sellItem(gs, keyItem)).toBeNull();
  });

  it('持ち込み中の道具を売り切ると配置が外れ、買い直しても自動では入らない', () => {
    const game = fresh();
    const apple = c.items.get('aomori-ringo')!;
    game.inventory[apple.id] = 2;
    game.party.bagItems = [apple.id, 'common-musubi-dama'];
    const partial = sellItem(game, apple)!;
    expect(partial.party.bagItems).toEqual(game.party.bagItems);
    const soldOut = sellItem(partial, apple)!;
    expect(soldOut.party.bagItems).toEqual(['common-musubi-dama']);
    expect(buyItem(soldOut, { itemId: apple.id, price: apple.price! })?.party.bagItems).toEqual([
      'common-musubi-dama',
    ]);
    expect(game.party.bagItems).toContain(apple.id);
  });

  it('やどやの ねだんは 100G で、おかねが あれば 100G はらって とまる', () => {
    expect(INN_PRICE).toBe(100);
    gs = fresh();
    const r = innRest(gs, { hp: 40, mp: 10 }, { map: 'aomori-town', x: 10, y: 20 });
    expect(r.paid).toBe(100);
    expect(r.state.player.gold).toBe(gs.player.gold - 100);
  });

  it('チャレンジ正解の無料宿泊は 0G で、HP・MP ぜんかいで とまれる', () => {
    gs = fresh();
    const hurt = { ...gs, player: { ...gs.player, hp: 3, mp: 0 } };
    const r = innRest(hurt, { hp: 40, mp: 10 }, { map: 'aomori-town', x: 10, y: 20 }, 0);
    expect(r.paid).toBe(0);
    expect(r.state.player.gold).toBe(gs.player.gold);
    expect(r.state.player.hp).toBe(40);
    expect(r.state.player.mp).toBe(10);
  });

  it('やどやは HP ぜんかい＋もどり先。おかねが無くても とまれる', () => {
    gs = fresh();
    const hurt = { ...gs, player: { ...gs.player, hp: 3, mp: 0, gold: 0 } };
    const r = innRest(hurt, { hp: 40, mp: 10 }, { map: 'aomori-town', x: 10, y: 20 });
    expect(r.paid).toBe(0);
    expect(r.state.player.hp).toBe(40);
    expect(r.state.progress.lastInn).toEqual({ map: 'aomori-town', x: 10, y: 20 });
  });

  it('正規の宿泊は旧dev由来の隔離を入力を壊さず解除する', () => {
    gs = fresh();
    gs.progress.counters['visit:niigata-town'] = 1;
    gs.progress.lastInn = { map: 'niigata-town', x: 80, y: 96 };
    const quarantined = normalizeUnavailableDeveloperTravel(gs, c.world, true, 2_000);
    const before = structuredClone(quarantined);

    const rested = innRest(
      quarantined,
      { hp: 40, mp: 10 },
      { map: 'niigata-town', x: 10, y: 20 },
      0,
      3_000,
    ).state;

    expect(quarantined).toEqual(before);
    expect(developerVisitQuarantined(rested.progress.counters, 'niigata-town')).toBe(false);
    expect(developerInnQuarantined(rested.progress.counters, 'niigata-town')).toBe(false);
  });

  it('不正な負の宿代でお金を増やさない', () => {
    gs = fresh();
    const before = gs.player.gold;
    const result = innRest(gs, { hp: 40, mp: 10 }, { map: 'aomori-town', x: 10, y: 20 }, -100);
    expect(result.paid).toBe(INN_PRICE);
    expect(result.state.player.gold).toBe(before - INN_PRICE);
  });

  it('かじやは ざいりょうが そろうと つくれる', () => {
    gs = fresh();
    const rc = knownRecipes(c.recipes.values(), gs).find((r) => r.id === 'rc-nebuta-no-kabuto')!;
    expect(canCraft(gs, rc)).toBe(false);
    const rich = structuredClone(gs);
    for (const m of rc.materials) rich.inventory[m.itemId] = m.n;
    const next = craft(rich, rc)!;
    expect(next.inventory[rc.result.itemId]).toBe(rc.result.n);
    expect(rc.materials.every((m) => next.inventory[m.itemId] === 0)).toBe(true);
  });

  it('同じ素材が複数行あるレシピは必要数を合算し、在庫を負数にしない', () => {
    gs = fresh();
    gs.inventory['aomori-ringo'] = 2;
    const recipe = {
      id: 'duplicate-material-test',
      result: { itemId: 'aomori-ringo-no-yoroi', n: 1 },
      materials: [
        { itemId: 'aomori-ringo', n: 2 },
        { itemId: 'aomori-ringo', n: 1 },
      ],
      gold: 0,
      unlockedByDefault: true,
    };

    expect(canCraft(gs, recipe)).toBe(false);
    expect(craft(gs, recipe)).toBeNull();
    expect(gs.inventory['aomori-ringo']).toBe(2);
  });

  it.each([3, Number.MAX_SAFE_INTEGER])(
    '素材と完成品が同じとき、消費後の在庫に加算する（作成前 %s 個）',
    (initial) => {
      gs = fresh();
      const itemId = 'aomori-ringo';
      gs.inventory[itemId] = initial;
      const recipe = {
        id: 'same-result-material-test',
        result: { itemId, n: 1 },
        materials: [{ itemId, n: 2 }],
        gold: 0,
        unlockedByDefault: true,
      };

      expect(canCraft(gs, recipe)).toBe(true);
      expect(craft(gs, recipe)?.inventory[itemId]).toBe(initial - 1);
      expect(gs.inventory[itemId]).toBe(initial);
    },
  );

  it('完成品の所持数が安全整数を超える場合は制作しない', () => {
    gs = fresh();
    const recipe = knownRecipes(c.recipes.values(), gs).find((r) => r.id === 'rc-nebuta-no-kabuto')!;
    for (const material of recipe.materials) gs.inventory[material.itemId] = material.n;
    gs.inventory[recipe.result.itemId] = Number.MAX_SAFE_INTEGER;

    expect(canCraft(gs, recipe)).toBe(false);
    expect(craft(gs, recipe)).toBeNull();
    expect(gs.inventory[recipe.result.itemId]).toBe(Number.MAX_SAFE_INTEGER);
  });
});

describe('けいじばん', () => {
  it('仲間にしたネブタンは報告前に進化しても依頼を達成できる', () => {
    const mission = missionsFor(c.areas.get('aomori')!, c.monsters, c.items, titles).find(
      (entry) => entry.id === 'aomori-ms-04',
    )!;
    const game = acceptMission(chooseStoryCompanion(fresh(), 'iwate-kagurabi'), mission);
    const owned = game.party.owned[0]!;
    owned.monsterId = 'aomori-nebutan';
    expect(missionStatus(game, mission)).toBe('ready');

    game.progress.counters['recruit:aomori-nebutan'] = 1;
    game.inventory['aomori-nebuta-no-omamori'] = 1;
    const evolved = evolve(game, owned.uid, c.monsters, c.xp.monster)!;
    expect(evolved.party.owned[0]?.monsterId).toBe('aomori-nebuta-musha');
    expect(missionStatus(evolved, mission)).toBe('ready');
    expect(completeMission(evolved, mission)?.state.progress.missions[mission.id]?.status).toBe('done');
  });

  it('たのみごとの無い県にも 自動で用意される', () => {
    const ms = missionsFor(c.areas.get('akita')!, c.monsters, c.items, titles);
    expect(ms.length).toBeGreaterThanOrEqual(2);
    expect(
      ms.every((m) => c.monsters.has(m.condition.split(':')[1]!) || c.items.has(m.condition.split(':')[1]!)),
    ).toBe(true);
  });

  it('自動依頼は対象の食べ物が見つかった時点でアイテム走査を止める', () => {
    const area = c.areas.get('akita')!;
    const items = new Map(c.items);
    const expected = missionsFor(area, c.monsters, items, titles);
    const foodId = expected
      .find(({ condition }) => condition.startsWith('collect:'))!
      .condition.split(':')[1];
    const throughFood = [...items.values()].findIndex(({ id }) => id === foodId) + 1;
    expect(throughFood).toBeGreaterThan(0);
    expect(throughFood).toBeLessThan(items.size);
    const iterator = items.values();
    const next = vi.spyOn(iterator, 'next');
    vi.spyOn(items, 'values').mockReturnValue(iterator);

    expect(missionsFor(area, c.monsters, items, titles)).toEqual(expected);
    expect(next).toHaveBeenCalledTimes(throughFood);
  });

  it('たおす たのみごとは うけてから かぞえる → ほうこくで ごほうび', () => {
    gs = fresh();
    const m = missionsFor(c.areas.get('aomori')!, c.monsters, c.items, titles).find((x) =>
      x.condition.startsWith('defeat:'),
    )!;
    const [, target, n] = m.condition.split(':');
    gs.progress.counters[`defeat:${target}`] = 10; // うける前に たおした分は かぞえない
    expect(missionStatus(gs, m)).toBe('new');
    let s = acceptMission(gs, m);
    expect(missionStatus(s, m)).toBe('accepted');
    s.progress.counters[`defeat:${target}`] = 10 + Number(n);
    expect(missionStatus(s, m)).toBe('ready');
    const done = completeMission(s, m)!;
    expect(missionStatus(done.state, m)).toBe('done');
    expect(done.lines.length).toBeGreaterThan(0);
    s = done.state;
    expect(completeMission(s, m)).toBeNull();
  });
  it('りんごを渡した後も達成済み依頼の進捗は10/10になる', () => {
    const mission = missionsFor(c.areas.get('aomori')!, c.monsters, c.items, titles).find(
      (entry) => entry.id === 'aomori-ms-03',
    )!;
    const accepted = acceptMission(fresh(), mission);
    expect(missionProgress(accepted, mission)).toEqual({ have: 0, need: 10 });
    accepted.inventory['aomori-ringo'] = 10;
    const done = completeMission(accepted, mission)!;

    expect(done.state.inventory['aomori-ringo']).toBe(0);
    expect(missionStatus(done.state, mission)).toBe('done');
    expect(missionProgress(done.state, mission)).toEqual({ have: 10, need: 10 });
  });
});

describe('まちの ひと・ずかんがかり', () => {
  it('町の人の おみやげは その人が はなす モチーフで かわり、どうぐは content にある', () => {
    for (const area of c.areas.values()) {
      for (const k of [1, 2, 3, 4]) {
        const r = villagerGift(area, `npc_talk_${k}`, c.items);
        expect(Object.keys(r).length).toBeGreaterThan(0);
        for (const it of r.items ?? []) expect(c.items.has(it.itemId)).toBe(true);
      }
    }
  });

  it('まつり・れきしの贈り物では代わりのおやつを探さない', () => {
    const area = c.areas.get('aomori')!;
    const motif = area.motifs[0]!;
    const items = new Map(c.items);
    const get = vi.spyOn(items, 'get');
    const first = { ...area, motifs: [{ ...motif, kind: 'festival' as const }] };
    const second = { ...area, motifs: [{ ...motif, kind: 'history' as const }] };
    expect(villagerGift(first, 'npc_talk_1', items)).toEqual({ gold: 30 });
    expect(villagerGift(second, 'npc_talk_1', items)).toEqual({ xp: 30 });
    expect(get).not.toHaveBeenCalled();
  });

  it('県の発見数を数えるとき長い発見履歴は一度だけ読む', () => {
    const area = c.areas.get('aomori')!;
    const game = fresh();
    const stamp = `aomori.${area.motifs[0]!.id}`;
    const history = [...Array.from({ length: 500 }, (_, index) => `outside.${index}`), stamp, stamp];
    let reads = 0;
    game.dex.motifs = new Proxy(history, {
      get(target, key, receiver) {
        if (typeof key === 'string' && /^\d+$/.test(key)) reads++;
        return Reflect.get(target, key, receiver);
      },
    });
    expect(evaluateDexClerk(game, area).progress.found).toBe(1);
    expect(reads).toBe(history.length);
  });

  it('めいしょを 3 こ 見つけるごとに 1 だん。もらうのは 1 回だけ', () => {
    const area = c.areas.get('aomori')!;
    gs = fresh();
    gs.dex.motifs = area.motifs.slice(0, 3).map((m) => `aomori.${m.id}`);
    const scan = vi.spyOn(area.motifs, 'filter');
    try {
      const { progress, reward } = evaluateDexClerk(gs, area);
      expect(scan).toHaveBeenCalledTimes(1);
      expect(progress).toMatchObject({ found: 3, tiers: 1, claimed: 0 });
      expect(reward!.state.player.gold).toBe(gs.player.gold + 30);
      expect(evaluateDexClerk(reward!.state, area)).toMatchObject({
        progress: { found: 3, tiers: 1, claimed: 1 },
        reward: null,
      });
    } finally {
      scan.mockRestore();
    }
  });
});
