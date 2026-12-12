import type { ContentIndex } from '../../core/content/loader';
import type { BattleEvent, BattleState } from '../../core/battle/types';
import {
  awardedBattleDrops,
  heroLevel,
  levelForXp,
  xpToNextLevel,
  type BattleSummary,
} from '../../core/progression/battleResult';
import type { GameState } from '../../core/state/schema';
import { hasStoryCompanion } from '../../core/progression/storyCompanion';
import { isMusubiDama } from '../../shared/musubiDama';
import { addProgressValue } from '../../shared/safeInteger';
import type { ResultView } from '../../ui/battle/store';

type VictoryEvent = Extract<BattleEvent, { t: 'victory' }>;

export function battleSummary(
  state: BattleState,
  victory: VictoryEvent | null,
  perfectBySubject: Readonly<Record<string, number>>,
): BattleSummary {
  return {
    outcome: state.outcome as BattleSummary['outcome'],
    enemyRefId: state.enemy.refId,
    enemyLevel: state.enemy.level,
    heroHp: state.ally.hero.hp,
    heroMp: state.ally.hero.mp,
    heroSkillMp: { ...state.ally.hero.skillMp },
    monsterSkillMp: Object.fromEntries(
      state.ally.monsters.map((monster) => [monster.id, { ...monster.skillMp }]),
    ),
    heroMaxHp: state.ally.hero.stats.hp,
    heroMaxMp: state.ally.hero.stats.mp,
    xp: victory?.xp ?? 0,
    gold: victory?.gold ?? 0,
    drops: victory?.drops ?? [],
    items: { ...state.ally.items },
    recruitAccepted: false,
    participantMonsterUids: state.ally.monsters.map((monster) => monster.id),
    perfectBySubject: { ...perfectBySubject },
  };
}

export function victoryResultView(
  summary: BattleSummary,
  victory: VictoryEvent | null,
  enemyName: string,
  game: GameState,
  content: ContentIndex,
  iconUrl: (item: ContentIndex['items'] extends Map<string, infer Item> ? Item : never) => string,
  forceRecruitOffer = false,
): ResultView {
  const table = content.xp.hero;
  const { xp, gold } = game.player;
  const nextXp = addProgressValue(xp, summary.xp);
  const fromLevel = heroLevel(game, table);
  const from = xpToNextLevel(table, fromLevel, xp, game.player.levelCap);
  const toLevel = Math.max(game.player.level, levelForXp(table, nextXp, game.player.levelCap));
  const to = xpToNextLevel(table, toLevel, nextXp, game.player.levelCap);
  const leveledUp = toLevel > fromLevel;
  const counts = new Map<string, number>();
  const showRecruitOffer = Boolean(victory?.recruitOffer && (hasStoryCompanion(game) || forceRecruitOffer));
  for (const id of awardedBattleDrops(game.inventory, summary)) counts.set(id, (counts.get(id) ?? 0) + 1);
  return {
    kind: 'victory',
    xp: nextXp - xp,
    gold: addProgressValue(gold, summary.gold) - gold,
    drops: [...counts].map(([id, count]) => {
      const item = content.items.get(id);
      return { name: item?.name ?? id, count, icon: item ? iconUrl(item) : undefined };
    }),
    level: toLevel,
    levelFrom: fromLevel,
    leveledUp,
    levelXp: Math.max(0, nextXp - (table[toLevel - 1] ?? 0)),
    levelXpNeeded: to.need === 0 ? undefined : (table[toLevel] ?? 0) - (table[toLevel - 1] ?? 0),
    xpFrom: leveledUp ? 0 : from.ratio,
    xpTo: to.ratio,
    needNext: to.need,
    recruitName: showRecruitOffer ? enemyName : undefined,
    goldLost: 0,
    bonus: victory?.bonus ?? 1,
    maxCombo: victory?.maxCombo ?? 0,
  };
}

export const defeatResultView = (goldLost: number): ResultView => ({
  kind: 'defeat',
  xp: 0,
  gold: 0,
  drops: [],
  xpFrom: 0,
  xpTo: 0,
  needNext: 0,
  goldLost,
  bonus: 1,
  maxCombo: 0,
});

/** The successful action identifies the exact talisman, even after earlier failed throws. */
export function capturedTalismanId(state: Pick<BattleState, 'outcome' | 'log'>): string | undefined {
  if (state.outcome !== 'recruited') return undefined;
  const recruited = [...state.log].reverse().find((event) => event.t === 'recruited');
  if (!recruited) return undefined;
  const used = state.log.find(
    (event) =>
      event.t === 'itemUsed' &&
      event.side === 'enemy' &&
      event.actionId === recruited.actionId &&
      isMusubiDama(event.itemId),
  );
  return used?.t === 'itemUsed' ? used.itemId : undefined;
}
