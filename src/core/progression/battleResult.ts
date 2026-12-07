/**
 * バトルの結果を GameState に反映する（GDD §4.5〜4.6）。純粋関数。
 * - 勝利: 経験値・ゴールド・ドロップ・撃破カウンタ
 * - 仲間化: パーティに追加
 * - 敗北: ゴールドを settings.defeatGoldLossRate だけ失い、HP/MP 全快（宿屋に戻る扱い）。装備・仲間は失わない
 * - 図鑑: 出会ったモンスターを登録
 * レベルアップ（ステータスの伸び）は Step 7 の progression で扱う。ここでは xp を足すだけ。
 */
import type { Settings } from '../content/schemas';
import type { GameState } from '../state/schema';
import { provisionalLevelCap } from './levelCap';
import { addProgressValue } from '../../shared/safeInteger';

export interface BattleSummary {
  outcome: 'victory' | 'defeat' | 'fled' | 'recruited';
  enemyRefId: string;
  enemyLevel: number;
  heroHp: number;
  heroMp: number;
  heroSkillMp?: Record<string, number>;
  monsterSkillMp?: Record<string, Record<string, number>>;
  heroMaxHp: number;
  heroMaxMp: number;
  xp: number;
  gold: number;
  drops: string[];
  /** 戦闘後の手持ちどうぐ（使ったぶん減っている） */
  items: Record<string, number>;
  /** 勝利後の「なかまにする？」で はい を選んだか */
  recruitAccepted: boolean;
  /** この戦闘へ出撃した仲間。勝利経験値の付与先。 */
  participantMonsterUids?: string[];
  /** 教科ごとの「かんぺき」回数（ミッション perfect:<subject>:<n> 用） */
  perfectBySubject: Record<string, number>;
}

export interface AppliedBattle {
  state: GameState;
  goldLost: number;
  newMonsterUid: string | null;
}

const bump = (rec: Record<string, number>, key: string, n = 1) => {
  rec[key] = addProgressValue(rec[key] ?? 0, n);
};

export function awardedBattleDrops(
  inventory: GameState['inventory'],
  summary: Pick<BattleSummary, 'items' | 'drops'>,
): string[] {
  const awarded = new Map<string, number>();
  return summary.drops.filter((id) => {
    const before = summary.items[id] ?? inventory[id] ?? 0;
    const count = awarded.get(id) ?? 0;
    if (addProgressValue(before, count + 1) - before <= count) return false;
    awarded.set(id, count + 1);
    return true;
  });
}

export function battleDefeatGoldLoss(gold: number, rate: number): number {
  return Math.floor(gold * rate);
}

export function applyBattleResult(
  prev: GameState,
  r: BattleSummary,
  settings: Pick<Settings, 'defeatGoldLossRate'>,
  now = Date.now(),
): AppliedBattle {
  const gs = structuredClone(prev);
  let goldLost = 0;
  let newMonsterUid: string | null = null;

  if (!gs.dex.monsters.includes(r.enemyRefId)) gs.dex.monsters.push(r.enemyRefId);
  gs.inventory = { ...gs.inventory, ...r.items };
  for (const [subject, n] of Object.entries(r.perfectBySubject))
    bump(gs.progress.counters, `perfect:${subject}`, n);

  if (r.outcome === 'defeat') {
    goldLost = battleDefeatGoldLoss(gs.player.gold, settings.defeatGoldLossRate);
    gs.player.gold -= goldLost;
    gs.player.hp = r.heroMaxHp;
    gs.player.mp = r.heroMaxMp;
    gs.player.skillMp = {};
    for (const monster of gs.party.owned) monster.skillMp = {};
  } else {
    gs.player.hp = Math.max(1, Math.min(r.heroMaxHp, r.heroHp));
    gs.player.mp = Math.max(0, Math.min(r.heroMaxMp, r.heroMp));
    if (r.heroSkillMp) gs.player.skillMp = { ...r.heroSkillMp };
    for (const monster of gs.party.owned) {
      const mp = r.monsterSkillMp?.[monster.uid];
      if (mp) monster.skillMp = { ...mp };
    }
  }

  if (r.outcome === 'victory') {
    gs.player.xp = addProgressValue(gs.player.xp, r.xp);
    const participants = new Set(r.participantMonsterUids ?? []);
    for (const monster of gs.party.owned) {
      if (participants.has(monster.uid)) monster.xp = addProgressValue(monster.xp, r.xp);
    }
    gs.player.gold = addProgressValue(gs.player.gold, r.gold);
    for (const id of r.drops) {
      bump(gs.inventory, id);
      if (!gs.dex.items.includes(id)) gs.dex.items.push(id);
    }
    bump(gs.progress.counters, `defeat:${r.enemyRefId}`);
  }

  if (r.outcome === 'recruited' || (r.outcome === 'victory' && r.recruitAccepted)) {
    let n = gs.party.owned.length + 1;
    while (gs.party.owned.some((o) => o.uid === `${r.enemyRefId}#${n}`)) n++;
    newMonsterUid = `${r.enemyRefId}#${n}`;
    // バッグに 入れるかは マスしだい（progression/bag.ts の stowNewMonster を Battle が よぶ）。ここでは あずけるだけ
    gs.party.owned.push({
      uid: newMonsterUid,
      monsterId: r.enemyRefId,
      level: r.enemyLevel,
      levelCap: provisionalLevelCap(r.enemyLevel, 100),
      xp: 0,
    });
    bump(gs.progress.counters, `recruit:${r.enemyRefId}`);
  }

  gs.updatedAt = now;
  return { state: gs, goldLost, newMonsterUid };
}

/** 次のレベルまでの残り経験値。xp.json は「index = Lv-1 に到達するのに必要な累積 XP」として読む */
export function xpToNextLevel(
  table: readonly number[],
  level: number,
  xp: number,
  levelCap = table.length,
): { need: number; ratio: number } {
  if (level >= levelCap) return { need: 0, ratio: 1 };
  const cur = table[level - 1] ?? 0;
  const next = table[level];
  if (next === undefined) return { need: 0, ratio: 1 };
  const span = Math.max(1, next - cur);
  return { need: Math.max(0, next - xp), ratio: Math.min(1, Math.max(0, (xp - cur) / span)) };
}

/** けいけんち から きまる レベル（xp.json の 表で、xp が とどいている いちばん 上の レベル） */
export function levelForXp(table: readonly number[], xp: number, levelCap = table.length): number {
  let level = 1;
  let upper = Math.min(Math.ceil(levelCap), table.length);
  while (level < upper) {
    const mid = Math.ceil((level + upper) / 2);
    const threshold = table[mid - 1];
    if (threshold !== undefined && xp >= threshold) level = mid;
    else upper = mid - 1;
  }
  return level;
}

/**
 * 主人公のレベル。古いセーブや戦闘外報酬直後でも表示・敵レベルが遅れないよう、
 * 保存済みレベルと経験値から求めたレベルの大きい方を返す。
 */
export function heroLevel(gs: GameState, table: readonly number[]): number {
  return Math.min(
    gs.player.levelCap,
    Math.max(gs.player.level, levelForXp(table, gs.player.xp, gs.player.levelCap)),
  );
}

/** XPから到達したレベルを保存値へ反映する。戦闘外報酬など全更新経路で共用する。 */
export function syncHeroLevel(gs: GameState, table: readonly number[]): GameState {
  const level = heroLevel(gs, table);
  return level === gs.player.level ? gs : { ...gs, player: { ...gs.player, level } };
}
