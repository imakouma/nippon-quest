import {
  KIZUNA_MUSUBI_DAMA_ID,
  KIWAMI_MUSUBI_DAMA_ID,
  KNOWLEDGE_TALISMAN_IDS,
} from '../../shared/musubiDama';
/**
 * 町の人の しごと（GDD §6）。純粋関数のみ。文言は持たない（画面側が ja.json の field.town* で文にする）。
 *  - おみせ：どうぐを かう（content の shop。無い県は その県の特産品）
 *  - やどや：とまると HP・MP が ぜんかい。負けたら ここに もどる（progress.lastInn）
 *  - かじや：レシピと ざいりょうで そうびを つくる
 *  - けいじばん：たのみごと（missions）を うけて、たっせいしたら ごほうび。無い県は モンスター退治などを 自動で用意
 *  - ずかんがかり：その県の めいしょ・とくさんを 見つけた数に おうじて ごほうび
 *  - まちの ひと：はじめて話すと、しごと（はなす 名所・特産品の しゅるい）に おうじた おみやげを くれる
 */
import type { Area, Item, Mission, Monster, Recipe, Reward } from '../content/schemas';
import type { GameState } from '../state/schema';
import { equipmentUnlocked } from './bag';
import { releaseDeveloperTravelQuarantine } from './developerTravel';
import { applyReward, type RewardLine } from './eventReward';
import { motifStamp } from './route';

export interface ShopEntry {
  itemId: string;
  price: number;
}

/** やどやの ねだん。おかねが たりなくても とめてくれる（おかねが無くて すすめなくならないように） */
export const INN_PRICE = 100;
/** 店の品数の上限（content の shop が無い県） */
const SHOP_MAX = 6;
export const MUSUBI_DAMA_ITEM_ID = 'common-musubi-dama';
/** MP かいふくの のみもの（小・中・大・全回復）。むすび玉と 同じく どこの おみせでも買える */
export const MP_DRINK_ITEM_IDS = [
  'common-mana-shizuku',
  'common-mana-mizu',
  'common-mana-drink',
  'common-mana-elixir',
] as const;

function inventoryTotalAfterAdding(gs: GameState, itemId: string, n: number, consumed = 0): number | null {
  const current = gs.inventory[itemId] ?? 0;
  const total = current - consumed + n;
  return Number.isSafeInteger(current) &&
    current >= consumed &&
    Number.isSafeInteger(n) &&
    n > 0 &&
    Number.isSafeInteger(total)
    ? total
    : null;
}

/** その県の 名産の たべもの（HP が かいふくする。名所・特産品の じゅんで さいしょの もの）。宝箱・おみやげに つかう */
export function localFood(area: Area | undefined, items: ReadonlyMap<string, Item>): Item | undefined {
  for (const m of area?.motifs ?? []) {
    const it = items.get(`${area!.id}-${m.id}`);
    if (it?.kind === 'consumable' && it.use?.heal) return it;
  }
  return undefined;
}

// 東北の2本は初期支給（青森で再購入可）と鍛冶。他の地方は各県の店で両方を扱う。
const islandWeapons: Readonly<Partial<Record<string, readonly string[]>>> = {
  hokkaido: ['common-kori-no-ken', 'common-lavender-sickle'],
  kanto: ['common-kaminari-hammer', 'common-daruma-mace'],
  hokuriku: ['common-hoshi-no-tsue', 'common-dou-no-ken'],
  koshinetsu: ['common-tetsu-no-ono', 'common-grape-staff'],
  tokai: ['common-kaze-no-ogi', 'common-pearl-trident'],
  kinki: ['common-take-yari', 'common-takoyaki-pick'],
  chugoku: ['common-mikazuki-no-yumi', 'common-sand-dagger'],
  shikoku: ['common-sakura-no-fude', 'common-naruto-ring'],
  'kyushu-okinawa': ['common-honoo-no-tachi', 'common-shisa-club'],
};

/** おみせの 品ぞろえ。content の area.shop があれば それ、無ければ その県の たべもの・そざい */
export function shopStock(area: Area, items: ReadonlyMap<string, Item>): ShopEntry[] {
  const out = area.shop.filter((entry) => items.has(entry.itemId));
  if (!area.shop.length) {
    for (const item of items.values()) {
      if (item.areaOrigin !== area.id || !item.price) continue;
      if (item.kind !== 'consumable' && item.kind !== 'material') continue;
      out.push({ itemId: item.id, price: item.price });
      if (out.length === SHOP_MAX) break;
    }
  }
  for (const id of [
    ...(islandWeapons[area.island] ?? []),
    MUSUBI_DAMA_ITEM_ID,
    KIZUNA_MUSUBI_DAMA_ID,
    KIWAMI_MUSUBI_DAMA_ID,
    ...Object.values(KNOWLEDGE_TALISMAN_IDS),
  ]) {
    const item = items.get(id);
    if (item?.price && !out.some((entry) => entry.itemId === id)) out.push({ itemId: id, price: item.price });
  }
  for (const id of MP_DRINK_ITEM_IDS) {
    const drink = items.get(id);
    if (drink?.price && !out.some((entry) => entry.itemId === drink.id)) {
      out.push({ itemId: drink.id, price: drink.price });
    }
  }
  return out;
}

export function hasRoomForPurchasedItem(game: GameState, itemId: string): boolean {
  return inventoryTotalAfterAdding(game, itemId, 1) !== null;
}

/** かう。おかねが たりなければ null */
export function buyItem(prev: GameState, e: ShopEntry, n = 1, now = Date.now()): GameState | null {
  if (!Number.isInteger(n) || n <= 0 || !Number.isSafeInteger(e.price) || e.price <= 0) return null;
  const cost = e.price * n;
  if (!Number.isSafeInteger(cost)) return null;
  if (prev.player.gold < cost) return null;
  const itemTotal = inventoryTotalAfterAdding(prev, e.itemId, n);
  if (itemTotal === null) return null;
  const gs = structuredClone(prev);
  gs.player.gold -= cost;
  gs.inventory[e.itemId] = itemTotal;
  if (!gs.dex.items.includes(e.itemId)) gs.dex.items.push(e.itemId);
  gs.updatedAt = now;
  return gs;
}

export function sellPrice(item: Pick<Item, 'kind' | 'price'>): number | null {
  if (item.kind === 'key' || !item.price || item.price <= 0) return null;
  return Math.max(1, Math.floor(item.price / 2));
}

/** うる。装備中の品は inventory から外れているため、所持している余剰品だけが対象になる。 */
export function sellItem(prev: GameState, item: Item, n = 1, now = Date.now()): GameState | null {
  const price = sellPrice(item);
  if (price === null || !Number.isInteger(n) || n <= 0 || (prev.inventory[item.id] ?? 0) < n) return null;
  const income = price * n;
  if (!Number.isSafeInteger(income) || !Number.isSafeInteger(prev.player.gold + income)) return null;
  const gs = structuredClone(prev);
  gs.inventory[item.id] = (gs.inventory[item.id] ?? 0) - n;
  if (gs.inventory[item.id] === 0) gs.party.bagItems = gs.party.bagItems.filter((id) => id !== item.id);
  gs.player.gold += income;
  gs.updatedAt = now;
  return gs;
}

/** やどやに とまる：HP・MP ぜんかい、ここを「さいごに とまった やどや」にする。paid＝はらった おかね */
export function innRest(
  prev: GameState,
  max: { hp: number; mp: number },
  inn: { map: string; x: number; y: number },
  price = INN_PRICE,
  now = Date.now(),
): { state: GameState; paid: number } {
  const gs = structuredClone(prev);
  const safePrice = Number.isInteger(price) && price >= 0 ? price : INN_PRICE;
  const paid = gs.player.gold >= safePrice ? safePrice : 0;
  gs.player.gold -= paid;
  gs.player.hp = max.hp;
  gs.player.mp = max.mp;
  gs.player.skillMp = {};
  for (const monster of gs.party.owned) monster.skillMp = {};
  gs.progress.lastInn = inn;
  releaseDeveloperTravelQuarantine(gs.progress.counters, inn.map);
  gs.updatedAt = now;
  return { state: gs, paid };
}

// ───────────────────────── かじや ─────────────────────────

/** 津軽海峡は一度きり。レシピを逃した冒険でも、東北クリア後は素材を集めて作れる。 */
export function knownRecipes(recipes: Iterable<Recipe>, gs: GameState): Recipe[] {
  const visitedStrait = equipmentUnlocked(gs) && gs.progress.eventsDone.includes('aomori-ev-kaikyo');
  return [...recipes].filter(
    (r) =>
      r.unlockedByDefault ||
      gs.progress.unlockedRecipes.includes(r.id) ||
      (visitedStrait && r.id === 'rc-maguro-zutsuki'),
  );
}

function materialTotals(r: Recipe): Map<string, number> | null {
  const totals = new Map<string, number>();
  for (const material of r.materials) {
    const total = (totals.get(material.itemId) ?? 0) + material.n;
    if (!Number.isSafeInteger(total) || total <= 0) return null;
    totals.set(material.itemId, total);
  }
  return totals;
}

export function canCraft(gs: GameState, r: Recipe): boolean {
  const totals = materialTotals(r);
  return (
    totals !== null &&
    inventoryTotalAfterAdding(gs, r.result.itemId, r.result.n, totals.get(r.result.itemId)) !== null &&
    gs.player.gold >= r.gold &&
    [...totals].every(([itemId, n]) => (gs.inventory[itemId] ?? 0) >= n)
  );
}

/** ざいりょうと おかねを つかって つくる。たりなければ null */
export function craft(prev: GameState, r: Recipe, now = Date.now()): GameState | null {
  if (!canCraft(prev, r)) return null;
  const totals = materialTotals(r)!;
  const gs = structuredClone(prev);
  gs.player.gold -= r.gold;
  for (const [itemId, n] of totals) gs.inventory[itemId] = (gs.inventory[itemId] ?? 0) - n;
  gs.inventory[r.result.itemId] = inventoryTotalAfterAdding(gs, r.result.itemId, r.result.n)!;
  if (!gs.dex.items.includes(r.result.itemId)) gs.dex.items.push(r.result.itemId);
  gs.updatedAt = now;
  return gs;
}

// ───────────────────────── けいじばん ─────────────────────────

export interface MissionTitles {
  defeat: (monster: string, n: number) => string;
  collect: (item: string, n: number) => string;
}

/**
 * けいじばんの たのみごと。content に missions が無い県は、その県の モンスター退治 2 つと
 * 特産品あつめ 1 つを 用意する（id は <県>-ms-auto-<n>）
 */
export function missionsFor(
  area: Area,
  monsters: ReadonlyMap<string, Monster>,
  items: ReadonlyMap<string, Item>,
  titles: MissionTitles,
): Mission[] {
  if (area.missions.length) return area.missions;
  const out: Mission[] = [];
  const giverNpc = 'npc_board';
  const foes = [
    ...new Set(
      area.encounters
        .filter((e) => e.zone === 'field')
        .flatMap((e) => e.table.map((x) => x.monsterId))
        .filter((id) => monsters.has(id) && !monsters.get(id)!.isBoss),
    ),
  ].slice(0, 2);
  foes.forEach((id, k) => {
    const n = 3 + k * 2;
    out.push({
      id: `${area.id}-ms-auto-${out.length + 1}`,
      title: titles.defeat(monsters.get(id)!.name, n),
      giverNpc,
      condition: `defeat:${id}:${n}`,
      reward: { gold: 40 + k * 30, xp: 20 + k * 20 },
    });
  });
  for (const food of items.values()) {
    if (
      food.areaOrigin !== area.id ||
      food.kind !== 'consumable' ||
      !area.motifs.some((motif) => food.id === `${area.id}-${motif.id}`)
    )
      continue;
    out.push({
      id: `${area.id}-ms-auto-${out.length + 1}`,
      title: titles.collect(food.name, 2),
      giverNpc,
      condition: `collect:${food.id}:2`,
      // ごほうびは おかね（むかしの やくそう 3 こぶんを 足した）
      reward: { gold: 100 },
    });
    break;
  }
  return out;
}

export type MissionStatus = 'new' | 'accepted' | 'ready' | 'done';

/** condition の いまの数。defeat / perfect は うけたときの数（missions[id].progress）からの ふえた分 */
function conditionCount(gs: GameState, m: Mission, base: number): { have: number; need: number } {
  const [kind = '', target = '', nStr] = m.condition.split(':');
  const need = kind === 'event' || kind === 'recruit' ? 1 : Number(nStr ?? 1);
  const c = gs.progress.counters;
  switch (kind) {
    case 'defeat':
    case 'perfect':
      return { have: Math.max(0, (c[`${kind}:${target}`] ?? 0) - base), need };
    case 'collect':
      return { have: gs.inventory[target] ?? 0, need };
    case 'recruit': {
      const recruited = (c[`recruit:${target}`] ?? 0) > 0;
      return { have: recruited || gs.party.owned.some((o) => o.monsterId === target) ? 1 : 0, need };
    }
    case 'event':
      return { have: gs.progress.eventsDone.includes(target) ? 1 : 0, need };
    default:
      return { have: 0, need };
  }
}

export function missionProgress(gs: GameState, m: Mission): { have: number; need: number } {
  const rec = gs.progress.missions[m.id];
  const p = conditionCount(gs, m, rec?.progress ?? 0);
  return { have: rec?.status === 'done' ? p.need : Math.min(p.have, p.need), need: p.need };
}

export function missionStatus(gs: GameState, m: Mission): MissionStatus {
  const rec = gs.progress.missions[m.id];
  if (!rec) return 'new';
  if (rec.status === 'done') return 'done';
  const p = missionProgress(gs, m);
  return p.have >= p.need ? 'ready' : 'accepted';
}

/** たのみごとを うける。defeat / perfect は いまの数を おぼえておき、そこから かぞえる */
export function acceptMission(prev: GameState, m: Mission, now = Date.now()): GameState {
  if (prev.progress.missions[m.id]) return prev;
  const gs = structuredClone(prev);
  const [kind = '', target = ''] = m.condition.split(':');
  const base = kind === 'defeat' || kind === 'perfect' ? (gs.progress.counters[`${kind}:${target}`] ?? 0) : 0;
  gs.progress.missions[m.id] = { status: 'accepted', progress: base };
  gs.updatedAt = now;
  return gs;
}

/** たっせいを ほうこく：ごほうびを もらう。collect は あつめた どうぐを わたす。まだなら null */
export function completeMission(
  prev: GameState,
  m: Mission,
  now = Date.now(),
): { state: GameState; lines: RewardLine[] } | null {
  if (missionStatus(prev, m) !== 'ready') return null;
  const gs = structuredClone(prev);
  const [kind = '', target = '', nStr] = m.condition.split(':');
  if (kind === 'collect') gs.inventory[target] = Math.max(0, (gs.inventory[target] ?? 0) - Number(nStr ?? 1));
  const rec = gs.progress.missions[m.id]!;
  gs.progress.missions[m.id] = { ...rec, status: 'done' };
  return applyReward(gs, m.reward, now);
}

// ───────────────────────── まちの ひと・ずかんがかり ─────────────────────────

export const giftKey = (mapKey: string, npc: string): string => `gift:${mapKey}:${npc}`;

/** 町の人が はなす 名所・特産品（どれかは 名前の さいごの番号で決まる） */
export function villagerMotif(area: Area | undefined, npcName: string): Area['motifs'][number] | undefined {
  const motifs = area?.motifs ?? [];
  const k = Number(/\d+$/.exec(npcName)?.[0] ?? 0);
  return motifs.length ? motifs[(k * 7 + 3) % motifs.length] : undefined;
}

/**
 * 町の人の おみやげ（はじめて 話したとき 1 回だけ）。はなす モチーフの しゅるい＝その人の しごと で かわる：
 * たべもの・こうげいひん → その特産品 / めいしょ・しぜん → その県の 名産の たべもの 2 こ / まつり → おかね / れきし → けいけんち
 */
export function villagerGift(
  area: Area | undefined,
  npcName: string,
  items: ReadonlyMap<string, Item>,
): Reward {
  const motif = villagerMotif(area, npcName);
  if (motif && area) {
    switch (motif.kind) {
      case 'food':
      case 'craft': {
        const own = `${area.id}-${motif.id}`;
        if (items.has(own)) return { items: [{ itemId: own, n: 1 }] };
        break;
      }
      case 'festival':
        return { gold: 30 };
      case 'history':
        return { xp: 30 };
    }
  }
  const food = localFood(area, items);
  return food ? { items: [{ itemId: food.id, n: 2 }] } : { gold: 20 };
}

/** ずかんがかりの ごほうび：その県の めいしょ・とくさんを DEX_STEP こ 見つけるごとに 1 だん */
export const DEX_STEP = 3;
export const dexRewardKey = (areaId: string): string => `dexReward:${areaId}`;

export function dexProgress(
  gs: GameState,
  area: Area,
): { found: number; total: number; tiers: number; claimed: number } {
  const total = area.motifs.length;
  const discovered = new Set(gs.dex.motifs);
  const found = area.motifs.filter((m) => discovered.has(motifStamp(area.id, m.id))).length;
  return {
    found,
    total,
    tiers: Math.floor(found / DEX_STEP) + (found === total && total % DEX_STEP ? 1 : 0),
    claimed: gs.progress.counters[dexRewardKey(area.id)] ?? 0,
  };
}

/** まだ もらっていない だんの ごほうびを まとめて もらう。1 だん＝おかね 30・けいけんち 30 */
export function evaluateDexClerk(
  prev: GameState,
  area: Area,
  now = Date.now(),
): { progress: ReturnType<typeof dexProgress>; reward: { state: GameState; lines: RewardLine[] } | null } {
  const progress = dexProgress(prev, area);
  const n = progress.tiers - progress.claimed;
  if (n <= 0) return { progress, reward: null };
  const reward = applyReward(prev, { gold: 30 * n, xp: 30 * n }, now);
  reward.state.progress.counters[dexRewardKey(area.id)] = progress.tiers;
  return { progress, reward };
}
