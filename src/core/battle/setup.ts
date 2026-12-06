/**
 * バトルの組み立て（GameState + content → Party / 出現モンスター）。純粋関数のみ。
 * Scene はここで作った Party を createBattle() に渡すだけ。
 */
import type { ContentIndex } from '../content/loader';
import type { Area, Monster } from '../content/schemas';
import {
  encounterCandidates,
  selectEncounterTable,
  type EncounterUnlocks,
  type EncounterZone,
} from '../encounter/contentAdapter';
import { activeEquipment, adjacencyBonus, bagContext, battleRosterUids } from '../progression/bag';
import { heroLevel } from '../progression/battleResult';
import { resolveSkillLoadout } from '../progression/heroSkillLoadout';
import { applySpecialtyTreasureBonus, specialtyTreasureBonus } from '../progression/specialty';
import type { Rng } from '../rng';
import { STARTER_HERO_STATS } from '../state/newGame';
import type { GameState } from '../state/schema';
import { pokemonLikeBaseDamage } from './damage';
import { makeHero, makeMonster, makeParty, statsAtLevel } from './factory';
import type { BattleRuleset } from './ruleset';
import type { Party } from './types';

export {
  selectEncounterTable as encounterTable,
  zoneForGround,
  zoneForMap,
  type EncounterUnlocks,
  type EncounterZone,
} from '../encounter/contentAdapter';

export function heroFromGameState(
  gs: GameState,
  c: Pick<ContentIndex, 'areas' | 'items' | 'sets' | 'monsters' | 'xp' | 'settings' | 'skills'>,
): Party['hero'] {
  const p = gs.player;
  const equipment = activeEquipment(gs);
  const hero = makeHero(
    {
      name: p.name,
      level: heroLevel(gs, c.xp.hero),
      baseStats: p.baseStats,
      growth: c.settings.heroGrowth,
      skills: p.skills,
      equipment,
      bonusWis: p.bonusWis,
      post100GrowthRate: c.settings.levelCaps.heroPost100GrowthRate,
    },
    c.items,
    c.sets,
  );
  const granted = Object.values(equipment).flatMap((id) =>
    id ? (c.items.get(id)?.grantsSkill ? [c.items.get(id)!.grantsSkill!] : []) : [],
  );
  const loadout = resolveSkillLoadout(
    p.skillLoadout,
    p.skills,
    granted,
    c.skills,
    c.settings.subjectGauge.uniqueSkills,
  );
  hero.skills = [...loadout.normal, ...loadout.charge];
  hero.skillLoadoutActive = true;
  hero.stats = applySpecialtyTreasureBonus(hero.stats, specialtyTreasureBonus(gs, c.areas, c.items));
  // バッグで主人公に隣接した仲間の属性支援。戦闘方式そのものは従来のターン制を保つ。
  const adjacent = adjacencyBonus(gs, bagContext(gs, c), hero.stats);
  for (const [k, v] of Object.entries(adjacent.stats)) hero.stats[k as keyof typeof hero.stats] += v ?? 0;
  // 戦闘は今の HP/MP から始まる（前の戦闘のダメージを持ち越す）。0 で始まらないよう最低 1
  hero.hp = Math.max(1, Math.min(hero.stats.hp, p.hp));
  hero.mp = Math.max(0, Math.min(hero.stats.mp, p.mp));
  hero.skillMp = { ...p.skillMp };
  return hero;
}

export function battleCompanionDefinitions(
  gs: GameState,
  definitions: ReadonlyMap<string, Monster>,
  roster: readonly string[],
) {
  const remaining = new Set(roster);
  const owned = new Map<string, GameState['party']['owned'][number]>();
  for (const companion of gs.party.owned) {
    if (!remaining.size) break;
    const uid = companion.uid;
    if (remaining.delete(uid)) owned.set(uid, companion);
  }
  return roster.flatMap((uid) => {
    const companion = owned.get(uid);
    const definition = companion && definitions.get(companion.monsterId);
    return companion && definition ? [{ companion, definition }] : [];
  });
}

export function partyFromGameState(
  gs: GameState,
  c: Pick<ContentIndex, 'areas' | 'items' | 'sets' | 'monsters' | 'xp' | 'settings' | 'skills'>,
): Party {
  const hero = heroFromGameState(gs, c);
  const monsters = battleCompanionDefinitions(gs, c.monsters, battleRosterUids(gs)).map(
    ({ companion, definition }) => {
      const member = makeMonster(definition, companion.level, companion.uid);
      if (companion.nickname) member.name = companion.nickname;
      member.skillMp = { ...companion.skillMp };
      return member;
    },
  );
  // content に 無い どうぐ（なくした やくそう など、前の セーブに のこっている もの）は もちこまない
  const items = Object.fromEntries(
    gs.party.bagItems.flatMap((id) => {
      const item = c.items.get(id);
      const count = gs.inventory[id] ?? 0;
      return item?.kind === 'consumable' && item.use && count > 0 ? [[id, count]] : [];
    }),
  );
  const party = makeParty(hero, monsters, items);
  const active = monsters.findIndex((member) => member.id === gs.party.activeUid);
  party.activeMonsterIndex = Math.max(0, active);
  return party;
}

const normalPowerByGrade = [40, 80, 125, 180, 245, 320] as const;
const companionDurabilityByGrade = [2.25, 1.65, 1.55, 1.45, 1.35, 1.25] as const;

// 同レベル・仲間ありで、装備なしでも4ターン以内の勝利が繰り返されたボス。
const shortBossEncounters = new Set([
  'fukuoka-midboss-banana-taisho',
  'hokkaido-lastboss-clark',
  'ishikawa-boss-yukitsuri-oomatsu',
  'kyoto-midboss-kayabuki-monban',
  'nagasaki-lastboss-siebold',
  'nara-midboss-hitome-senbon',
  'saitama-lastboss-shibusawa-eiichi',
  'shizuoka-lastboss-tokugawa-ieyasu',
  'wakayama-lastboss-tokugawa-yoshimune',
  'yamagata-lastboss-matsuo-basho',
]);

export function makeEncounterEnemy(
  def: Parameters<typeof makeMonster>[0],
  level: number,
  grade: GameState['learning']['grade'],
  growth: ContentIndex['settings']['heroGrowth'],
  kind: BattleRuleset['id'] = def.isBoss ? 'boss' : 'normal',
  hasActiveCompanion = false,
) {
  const enemy = makeMonster(def, level, 'enemy');
  if (kind === 'tutorial' || kind === 'event') return enemy;

  // 同レベル・初期装備なし・習得直後の通常技を基準にする。
  const referenceHero = statsAtLevel(STARTER_HERO_STATS, growth, level);
  const attack =
    (referenceHero.scienceAtk + referenceHero.humanitiesAtk) / 2 + Math.floor(referenceHero.wis / 5);
  const defense = (enemy.stats.scienceDef + enemy.stats.humanitiesDef) / 2;
  const power = Math.round(normalPowerByGrade[grade - 1]! * 0.775);
  const baseDamage = pokemonLikeBaseDamage(level, power, attack, defense);

  // 満点3回・部分点1回、通常の乱数とコンボ込みの4発分より少し低い値。
  const targetHp = baseDamage * 5.8;
  const boss = kind === 'boss' || def.isBoss;
  const variation = Math.max(0.9, Math.min(1.1, enemy.hp / (16 + 3 * (level - 1))));
  // 仲間は前衛の1体だけが毎ターン追撃する。控えの人数で倍率を重ねない。
  const durability = boss ? 4 : hasActiveCompanion ? companionDurabilityByGrade[grade - 1]! : 1;
  // 序盤は主人公の技に対して追撃の比重が大きい。Lv.30までに補正を外す。
  const earlyLevelWeight = Math.max(0, Math.min(1, (30 - level) / 20));
  const extraBossHp = shortBossEncounters.has(def.id)
    ? 0.75
    : def.id === 'aomori-midboss-nebuta-taisho'
      ? 0.48
      : 0;
  const bossAdjustment = boss && hasActiveCompanion && grade <= 2 ? 1 + extraBossHp * earlyLevelWeight : 1;
  enemy.stats.hp = Math.round(targetHp * durability * variation * bossAdjustment);
  enemy.hp = enemy.stats.hp;
  return enemy;
}

/** ruleset が指定した供給元だけから戦闘用 party を解決する。 */
export function resolveBattleParty(
  ruleset: Pick<BattleRuleset, 'party'>,
  input: { saved: () => Party; provided?: Party },
): Party {
  if (ruleset.party.source === 'saved') return input.saved();
  if (!input.provided) throw new Error('provided party is required for this battle ruleset');
  return input.provided;
}

/** 県の encounters テーブルから 1 体抽選。テーブルが無ければ null */
export function pickEncounter(area: Pick<Area, 'encounters'>, zone: EncounterZone, rng: Rng): string | null {
  const table = selectEncounterTable(area, zone, null, null);
  if (!table) return null;
  return rng.weighted(table.table.map((entry) => ({ item: entry.monsterId, weight: entry.weight })));
}

/** 表から 1 体。報酬で解放されるモンスターは、解放済みになるまで候補から除く。 */
export function pickFromTable(
  table: Area['encounters'][number],
  rng: Rng,
  unlocks?: EncounterUnlocks,
): string | null {
  const candidates = encounterCandidates(table, unlocks);
  if (!candidates.length) return null;
  return rng.weighted(candidates.map((entry) => ({ item: entry.monsterId, weight: entry.weight })));
}

/**
 * 出現レベル。encounters にレベル帯が無いので当面は主人公レベル±1（最低 1）。
 * レベル帯を content に持たせるかは Step 10 のバランス調整で決める。
 */
export function encounterLevel(heroLevel: number, rng: Rng): number {
  return Math.min(100, Math.max(1, enemyScalingLevel(heroLevel) + rng.int(-1, 1)));
}

export function enemyScalingLevel(heroLevel: number, minimum = 1): number {
  return Math.min(100, Math.max(minimum, heroLevel));
}
