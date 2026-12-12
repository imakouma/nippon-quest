import { remainingSkillMp, skillMpLimit } from '../../core/battle/skillMp';
import { battleSkills, frontAlly, makeCompanion, SUBJECTS, type BattleDeps } from '../../core/battle/engine';
import {
  evaluateBattleCommand,
  evaluateBattleSkillsForSelection,
  type BattleCommandEvaluationContext,
} from '../../core/battle/commandEvaluation';
import type { BattleState, Combatant } from '../../core/battle/types';
import type { ContentIndex } from '../../core/content/loader';
import { heroLevel, xpToNextLevel } from '../../core/progression/battleResult';
import type { GameState } from '../../core/state/schema';
import type { Item, Monster, Skill, Subject } from '../../core/content/schemas';
import type { QuestionQuery } from '../../questions/contracts';
import type {
  AllyView,
  CommandOption,
  EnemyView,
  HudStore,
  ItemOption,
  SkillOption,
  SubjectGaugeView,
  SwapOption,
} from '../../ui/battle/store';
import { itemIconUrl } from '../../rendering/itemIcons';
import { t } from '../../ui/i18n';
import { recruitGiftId } from './recruitFlow';
import { buildStatusEffects } from './statusEffectViews';

const selectionContext = (context: BattleCommandEvaluationContext = {}): BattleCommandEvaluationContext => ({
  ...context,
  phase: 'selection',
});

export function battleItemAvailability(
  state: BattleState,
  item: Item,
  content: ContentIndex,
  context: BattleCommandEvaluationContext = {},
): Pick<ItemOption, 'disabled' | 'blockReason' | 'reason'> {
  const evaluation = evaluateBattleCommand(
    state,
    { kind: 'item', itemId: item.id, hasActionResult: false },
    content,
    selectionContext(context),
  );
  return {
    disabled: !evaluation.allowed,
    ...(evaluation.reason ? { blockReason: evaluation.reason } : {}),
    ...(item.use?.recruit && !evaluation.allowed ? { reason: t('battle.musubiUnavailable') } : {}),
  };
}

export function buildEnemyView(state: BattleState, hp = state.enemy.hp): EnemyView {
  const enemy = state.enemy;
  return {
    name: enemy.name,
    level: enemy.level,
    hp,
    maxHp: enemy.stats.hp,
    element: enemy.element,
    weakness: enemy.weakness,
    weaknessRevealed: enemy.weaknessRevealed,
    isBoss: state.isBossBattle,
    defMult: enemy.buffs.def?.mult ?? 1,
    effects: buildStatusEffects(enemy, enemy.skipTurns),
  };
}

const allyView = (combatant: Combatant, front: boolean, extra: Partial<AllyView>): AllyView => ({
  id: combatant.id,
  name: combatant.name,
  level: combatant.level,
  hp: combatant.hp,
  maxHp: combatant.stats.hp,
  element: combatant.element,
  isHero: combatant.isHero,
  defMult: combatant.buffs.def?.mult ?? 1,
  effects: buildStatusEffects(combatant),
  front,
  ...extra,
});

export function buildAllyViews(state: BattleState, game: GameState, content: ContentIndex): AllyView[] {
  const table = content.xp.hero;
  const { ratio } = xpToNextLevel(table, heroLevel(game, table), game.player.xp, game.player.levelCap);
  const front = frontAlly(state);
  const hero = allyView(state.ally.hero, state.ally.hero.id === front.id, { xpRatio: ratio });
  const partner = state.ally.monsters[state.ally.activeMonsterIndex];
  if (!partner) return [hero];
  const companion = state.companion?.id === partner.id ? state.companion : null;
  return [hero, allyView(partner, partner.id === front.id, { passive: companion?.passiveSkill?.subject })];
}

export function swapPartnerView(
  allies: AllyView[],
  state: BattleState,
  deps: BattleDeps,
  id: string,
  hp: number,
): AllyView[] {
  const hero = allies.find((ally) => ally.isHero);
  const partner = state.ally.monsters.find((monster) => monster.id === id);
  if (!hero || !partner) return allies;
  const passive = makeCompanion({ ...partner, hp }, deps)?.passiveSkill?.subject;
  return [{ ...hero, front: false }, allyView(partner, true, { hp, passive })];
}

export function buildGaugeViews(
  state: BattleState,
  deps: BattleDeps,
  content: ContentIndex,
  previous: readonly SubjectGaugeView[],
  grade: number,
): SubjectGaugeView[] {
  const max = content.settings.subjectGauge.max;
  const marksBySubject = new Map<Subject, Set<number>>();
  for (const {
    skill: { subject, costGauge },
  } of battleSkills(state, deps)) {
    let marks = marksBySubject.get(subject);
    if (!marks) {
      marks = new Set();
      marksBySubject.set(subject, marks);
    }
    if (costGauge > 0) marks.add(costGauge);
  }
  const boost = state.companion?.passiveSkill?.subject;
  const subjects: readonly Subject[] =
    grade <= 2
      ? ['kokugo', 'sansu', 'seikatsu']
      : SUBJECTS.filter((subject) => subject !== 'seikatsu' || marksBySubject.has(subject));
  return subjects.map((subject) => ({
    subject,
    value: state.player.subjectGauges[subject],
    max,
    marks: [...(marksBySubject.get(subject) ?? [])],
    boosted: boost === subject,
    gain: previous.find((gauge) => gauge.subject === subject)?.gain,
  }));
}

export function buildItemOptions(
  state: BattleState,
  content: ContentIndex,
  context: BattleCommandEvaluationContext = {},
): ItemOption[] {
  return Object.entries(state.ally.items).flatMap(([id, count]) => {
    const item = content.items.get(id);
    if (!item || count <= 0) return [];
    const availability = battleItemAvailability(state, item, content, context);
    if (availability.blockReason === 'item-unusable' || availability.blockReason === 'item-no-effect') {
      return [];
    }
    return [
      {
        id,
        name: item.name,
        count,
        blurb: item.blurb,
        icon: itemIconUrl(item),
        ...availability,
      },
    ];
  });
}

export function buildSwapOptions(
  state: BattleState,
  deps: BattleDeps,
  context: BattleCommandEvaluationContext = {},
): SwapOption[] {
  const ally = state.ally;
  return ally.monsters.map((monster, index) => {
    const evaluation = evaluateBattleCommand(
      state,
      { kind: 'swap', monsterIndex: index },
      deps,
      selectionContext(context),
    );
    return {
      index,
      name: monster.name,
      level: monster.level,
      hp: monster.hp,
      maxHp: monster.stats.hp,
      element: monster.element,
      passive: makeCompanion(monster, deps)?.passiveSkill?.subject,
      disabled: !evaluation.allowed,
      ...(evaluation.reason ? { blockReason: evaluation.reason } : {}),
      active: index === ally.activeMonsterIndex,
    };
  });
}

export function buildSkillOptions(input: {
  state: BattleState;
  deps: BattleDeps;
  context: (queryFor: (skill: Skill, actorId: string) => QuestionQuery) => BattleCommandEvaluationContext;
  queryFor: (skill: Skill) => QuestionQuery;
  nameOf: (id: string) => string;
  preparingLabel: string;
  lockedLabel?: string;
}): SkillOption[] {
  const { state, deps } = input;
  const queries = new Map<string, QuestionQuery>();
  const queryFor = (skill: Skill, actorId: string) => {
    const key = `${actorId}:${skill.id}`;
    const cached = queries.get(key);
    if (cached) return cached;
    const query = input.queryFor(skill);
    queries.set(key, query);
    return query;
  };
  const entries = evaluateBattleSkillsForSelection(state, deps, input.context(queryFor));
  const gains = Object.values(deps.settings.subjectGauge.charge);
  const minGain = Math.min(...gains);
  const maxGain = Math.max(...gains);
  const passive = state.companion?.passiveSkill;
  const hero = state.ally.hero;
  const companionId = state.companion?.id;
  const companion = companionId
    ? state.ally.monsters.find((monster) => monster.id === companionId)
    : undefined;
  return entries.map(({ entry, evaluation }) => {
    const { skill, actorId } = entry;
    const actor = actorId === hero.id ? hero : companion;
    const boost = passive?.subject === skill.subject ? passive.mult : 1;
    const continuing = actorId === hero.id && state.player.skillLock?.skillId === skill.id;
    return {
      key: `${actorId}:${skill.id}`,
      id: skill.id,
      actorId,
      by: actorId === state.ally.hero.id ? undefined : input.nameOf(actorId),
      name: skill.name,
      subject: skill.subject,
      gradeRange: queryFor(skill, actorId).gradeRange,
      element: skill.element,
      stars: skill.gauge,
      cost: continuing ? 0 : skill.costGauge,
      mp: remainingSkillMp(actor?.skillMp, skill.id),
      maxMp: skillMpLimit(skill.id),
      have: state.player.subjectGauges[skill.subject],
      chargeGain: [Math.round(minGain * boost), Math.round(maxGain * boost)],
      effect: skill.effect,
      flavor: skill.flavor,
      power: skill.effect === 'damage' ? skill.power : undefined,
      accuracy: skill.accuracy ?? 100,
      additionalEffect: skill.additionalEffect,
      disabled: !evaluation.allowed,
      ...(evaluation.reason ? { blockReason: evaluation.reason } : {}),
      reason:
        evaluation.reason === 'skill-locked'
          ? input.lockedLabel
          : evaluation.reason === 'question-unavailable'
            ? input.preparingLabel
            : undefined,
    };
  });
}

export function buildCommandOptions(input: {
  state: BattleState;
  deps: BattleDeps;
  context: BattleCommandEvaluationContext;
}): CommandOption[] {
  const { state, deps } = input;
  const context = selectionContext(input.context);
  const skills = evaluateBattleSkillsForSelection(state, deps, context);
  let firstItemEvaluation: ReturnType<typeof evaluateBattleCommand> | undefined;
  const itemAllowed = Object.entries(state.ally.items).some(([itemId, count]) => {
    if (!(count > 0)) return false;
    const evaluation = evaluateBattleCommand(
      state,
      { kind: 'item', itemId, hasActionResult: false },
      deps,
      context,
    );
    firstItemEvaluation ??= evaluation;
    return evaluation.allowed;
  });
  let firstSwapEvaluation: ReturnType<typeof evaluateBattleCommand> | undefined;
  const swapAllowed = state.ally.monsters.some((_, monsterIndex) => {
    const evaluation = evaluateBattleCommand(state, { kind: 'swap', monsterIndex }, deps, context);
    firstSwapEvaluation ??= evaluation;
    return evaluation.allowed;
  });
  const recruit = evaluateBattleCommand(state, { kind: 'recruit', useOwnedGift: true }, deps, context);
  const flee = evaluateBattleCommand(state, { kind: 'flee' }, deps, context);
  const skillAllowed = skills.some(({ evaluation }) => evaluation.allowed);
  const special = skills.some(({ entry, evaluation }) => entry.skill.costGauge > 0 && evaluation.allowed);
  const exhausted =
    !skillAllowed &&
    skills.length > 0 &&
    skills.every(({ entry }) => {
      const actor =
        entry.actorId === state.ally.hero.id
          ? state.ally.hero
          : state.ally.monsters.find((monster) => monster.id === entry.actorId);
      return remainingSkillMp(actor?.skillMp, entry.skill.id) === 0;
    });
  const resourceLocked =
    !skillAllowed &&
    !itemAllowed &&
    !swapAllowed &&
    !recruit.allowed &&
    !flee.allowed &&
    skills.some(({ evaluation }) => evaluation.reason === 'insufficient-skill-mp') &&
    skills.every(
      ({ evaluation }) =>
        evaluation.reason === 'insufficient-skill-mp' || evaluation.reason === 'insufficient-gauge',
    );
  const basicAttack =
    (exhausted || resourceLocked) && evaluateBattleCommand(state, { kind: 'attack' }, deps, context).allowed;
  const list: CommandOption[] = [
    {
      kind: basicAttack ? 'attack' : 'skill',
      disabled: !basicAttack && !skillAllowed,
      glow: special,
      ...(!basicAttack && !skillAllowed && skills[0]?.evaluation.reason
        ? { blockReason: skills[0].evaluation.reason }
        : {}),
    },
    {
      kind: 'item',
      disabled: !itemAllowed,
      ...(!itemAllowed && firstItemEvaluation?.reason ? { blockReason: firstItemEvaluation.reason } : {}),
    },
    {
      kind: 'swap',
      disabled: !swapAllowed,
      ...(!swapAllowed && firstSwapEvaluation?.reason ? { blockReason: firstSwapEvaluation.reason } : {}),
    },
    recruit.allowed
      ? { kind: 'recruit', disabled: false, glow: true }
      : {
          kind: 'flee',
          disabled: !flee.allowed,
          ...(flee.reason ? { blockReason: flee.reason } : {}),
        },
  ];
  return list;
}

/** Update the open menu and keep its cursor within the available options. */
export function refreshBattleMenu(
  hud: HudStore,
  skillOptions: () => SkillOption[],
  itemOptions: () => ItemOption[],
  swapOptions: () => SwapOption[],
): void {
  const current = hud.get();
  const clampCursor = (count: number) => Math.max(0, Math.min(current.cursor, count - 1));
  if (current.menu === 'skills') {
    const skills = skillOptions();
    hud.set({ skills, cursor: clampCursor(skills.length) });
  } else if (current.menu === 'items') {
    const items = itemOptions();
    hud.set({ items, cursor: clampCursor(items.length) });
  } else if (current.menu === 'swap') {
    const swaps = swapOptions();
    hud.set({ swaps, cursor: clampCursor(swaps.length) });
  }
}

export function battleCommandPrompt(
  state: BattleState,
  commands: readonly CommandOption[],
  content: ContentIndex,
  enemy: Monster,
): string {
  const lines = [t('battle.whatWillDo', { name: state.ally.hero.name })];
  if (state.player.skillLock) lines.push(t('battle.skillLockRemain', { n: state.player.skillLock.turns }));
  if (commands.some((command) => command.kind === 'recruit' && !command.disabled)) {
    const gift = recruitGiftId(state, enemy);
    lines.push(
      gift
        ? t('battle.recruitGiftHint', { item: content.items.get(gift)?.name ?? gift })
        : t('battle.recruitHint'),
    );
  }
  return lines.join('\n');
}
