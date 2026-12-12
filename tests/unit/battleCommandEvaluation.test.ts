import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/rendering/itemIcons', () => ({ itemIconUrl: () => 'data:image/png;base64,' }));
import {
  battleCommandRef,
  battleSkills,
  evaluateBattleCommand,
  type BattleCommandEvaluationContext,
} from '../../src/core/battle/commandEvaluation';
import { act, createBattle, type BattleDeps } from '../../src/core/battle/engine';
import { makeHero, makeMonster, makeParty } from '../../src/core/battle/factory';
import { resolveBattleRuleset } from '../../src/core/battle/ruleset';
import type { BattleState } from '../../src/core/battle/types';
import {
  buildCommandOptions,
  buildGaugeViews,
  buildItemOptions,
  buildSkillOptions,
  buildSwapOptions,
} from '../../src/scenes/battle/hudViews';
import { content, deps } from './helpers';

let D: BattleDeps;

beforeAll(async () => {
  D = await deps();
});

async function setup(withMonster = true): Promise<BattleState> {
  const c = await content();
  const hero = makeHero(
    {
      name: 'ハル',
      level: 5,
      baseStats: {
        hp: 40,
        mp: 10,
        scienceAtk: 8,
        humanitiesAtk: 8,
        scienceDef: 6,
        humanitiesDef: 6,
        spd: 7,
        wis: 5,
      },
      growth: { hp: 6, mp: 2, atk: 1.5, def: 1.2, spd: 1, wis: 1 },
      skills: ['sk-tashizan-giri', 'sk-kuku-rush'],
      equipment: {},
    },
    c.items,
    c.sets,
  );
  const enemy = makeMonster(c.monsters.get('aomori-ringoron')!, 3, 'enemy');
  const monsters = withMonster ? [makeMonster(c.monsters.get('aomori-nebutan')!, 4, 'pal')] : [];
  const party = makeParty(hero, monsters, {
    'aomori-ringo': 2,
    'common-musubi-dama': 1,
  });
  return createBattle({ ally: party, enemy, seed: 'command-evaluation' }, D);
}

const context = (over: Partial<BattleCommandEvaluationContext> = {}): BattleCommandEvaluationContext => ({
  storyCompanionUnlocked: true,
  phase: 'execution',
  ...over,
});

describe('evaluateBattleCommand', () => {
  it('こうげきの敵対象とターン消費を解決し、入力を変更しない', async () => {
    const state = await setup();
    const before = structuredClone(state);

    expect(evaluateBattleCommand(state, { kind: 'attack' }, D, context())).toEqual({
      allowed: true,
      reason: null,
      actorId: state.ally.hero.id,
      resolvedTargets: [{ side: 'enemy', combatantId: state.enemy.id }],
      costs: [],
      consumesTurn: true,
    });
    expect(state).toEqual(before);
  });

  it('必殺技の使用者・対象・ゲージ消費を解決する', async () => {
    const state = await setup();
    state.player.subjectGauges.sansu = 60;

    expect(
      evaluateBattleCommand(
        state,
        { kind: 'skill', skillId: 'sk-kuku-rush', actorId: state.ally.hero.id },
        D,
        context(),
      ),
    ).toMatchObject({
      allowed: true,
      reason: null,
      actorId: state.ally.hero.id,
      resolvedTargets: [{ side: 'enemy', combatantId: state.enemy.id }],
      costs: [{ kind: 'gauge', subject: 'sansu', amount: 50 }],
      consumesTurn: true,
    });
  });

  it.each([
    ['unknown-skill', { kind: 'skill', skillId: 'no-such-skill' } as const, {}],
    [
      'question-unavailable',
      { kind: 'skill', skillId: 'sk-tashizan-giri' } as const,
      { questionSkillKeys: new Set<string>() },
    ],
    ['insufficient-gauge', { kind: 'skill', skillId: 'sk-kuku-rush' } as const, {}],
  ])('%s を理由つきで拒否する', async (reason, ref, over) => {
    const state = await setup();
    expect(evaluateBattleCommand(state, ref, D, context(over))).toMatchObject({
      allowed: false,
      reason,
      costs: [],
      consumesTurn: false,
    });
  });

  it('倒れたオトモの必殺技を actor-unavailable として拒否する', async () => {
    const state = await setup();
    state.ally.monsters[0]!.hp = 0;
    state.companion = null;

    expect(
      evaluateBattleCommand(state, { kind: 'skill', skillId: 'sk-hinoko', actorId: 'pal' }, D, context()),
    ).toMatchObject({ allowed: false, reason: 'actor-unavailable' });
  });

  it('生存中でも覚えていない必殺技を skill-unavailable として拒否する', async () => {
    const state = await setup();

    expect(
      evaluateBattleCommand(
        state,
        { kind: 'skill', skillId: 'sk-hinoko', actorId: state.ally.hero.id },
        D,
        context(),
      ),
    ).toMatchObject({ allowed: false, reason: 'skill-unavailable' });
  });

  it('使えるどうぐが見つかった後は残りの所持品を評価しない', async () => {
    const state = await setup();
    state.ally.hero.hp = 1;
    const getItem = vi.fn((id: string) => D.items.get(id));
    const options = buildCommandOptions({
      state,
      deps: { ...D, items: { ...D.items, get: getItem } },
      context: context(),
    });

    expect(options.find(({ kind }) => kind === 'item')).toEqual({ kind: 'item', disabled: false });
    expect(getItem).toHaveBeenCalledWith('aomori-ringo');
    expect(getItem).not.toHaveBeenCalledWith('common-musubi-dama');
  });

  it('回復どうぐの最弱対象と所持数消費を解決する', async () => {
    const state = await setup();
    state.ally.monsters[0]!.hp = 1;

    expect(
      evaluateBattleCommand(state, { kind: 'item', itemId: 'aomori-ringo' }, D, context()),
    ).toMatchObject({
      allowed: true,
      resolvedTargets: [{ side: 'ally', combatantId: 'pal', monsterIndex: 0 }],
      costs: [{ kind: 'item', itemId: 'aomori-ringo', amount: 1 }],
      consumesTurn: true,
    });
  });

  it('効果のない回復どうぐと未解答のむすび玉を区別して拒否する', async () => {
    const state = await setup();
    expect(
      evaluateBattleCommand(state, { kind: 'item', itemId: 'aomori-ringo' }, D, context()),
    ).toMatchObject({
      allowed: false,
      reason: 'item-no-effect',
    });
    expect(
      evaluateBattleCommand(
        state,
        battleCommandRef({ kind: 'item', itemId: 'common-musubi-dama' }, false),
        D,
        context(),
      ),
    ).toMatchObject({ allowed: false, reason: 'action-result-required' });
  });

  it('不明・未所持・戦闘使用不可のどうぐを区別して拒否する', async () => {
    const state = await setup();
    const materialId = 'hokkaido-ryuhyo-no-shizuku';
    state.ally.items[materialId] = 1;

    expect(
      evaluateBattleCommand(state, { kind: 'item', itemId: 'no-such-item' }, D, context()),
    ).toMatchObject({
      allowed: false,
      reason: 'unknown-item',
    });
    expect(
      evaluateBattleCommand(state, { kind: 'item', itemId: 'okinawa-okinawa-pineapple' }, D, context()),
    ).toMatchObject({ allowed: false, reason: 'item-not-owned' });
    expect(evaluateBattleCommand(state, { kind: 'item', itemId: materialId }, D, context())).toMatchObject({
      allowed: false,
      reason: 'item-unusable',
    });
  });

  it('交代先を解決し、現在の仲間・倒れた仲間を拒否する', async () => {
    const state = await setup();
    const c = await content();
    state.ally.monsters.push(makeMonster(c.monsters.get('aomori-ringoron')!, 3, 'pal2'));

    expect(evaluateBattleCommand(state, { kind: 'swap', monsterIndex: 1 }, D, context())).toMatchObject({
      allowed: true,
      resolvedTargets: [{ side: 'ally', combatantId: 'pal2', monsterIndex: 1 }],
    });
    expect(evaluateBattleCommand(state, { kind: 'swap', monsterIndex: 0 }, D, context())).toMatchObject({
      allowed: false,
      reason: 'already-active',
    });
    expect(evaluateBattleCommand(state, { kind: 'swap', monsterIndex: 99 }, D, context())).toMatchObject({
      allowed: false,
      reason: 'invalid-swap-target',
    });
    state.ally.monsters[1]!.hp = 0;
    expect(evaluateBattleCommand(state, { kind: 'swap', monsterIndex: 1 }, D, context())).toMatchObject({
      allowed: false,
      reason: 'target-defeated',
    });
  });

  it('ボス逃走をターン非消費で拒否する', async () => {
    const state = await setup();
    state.isBossBattle = true;
    state.ruleset = resolveBattleRuleset({ isBossBattle: true });

    expect(evaluateBattleCommand(state, { kind: 'flee' }, D, context())).toMatchObject({
      allowed: false,
      reason: 'boss-flee-blocked',
      consumesTurn: false,
    });
  });

  it('仲間化の物語解放・HP・贈り物を同じ契約で判定する', async () => {
    const state = await setup();
    expect(
      evaluateBattleCommand(state, { kind: 'recruit' }, D, context({ storyCompanionUnlocked: false })),
    ).toMatchObject({ allowed: false, reason: 'recruit-locked' });
    expect(evaluateBattleCommand(state, { kind: 'recruit' }, D, context())).toMatchObject({
      allowed: false,
      reason: 'enemy-too-healthy',
    });
    expect(
      evaluateBattleCommand(state, { kind: 'recruit', itemId: 'not-the-gift' }, D, context()),
    ).toMatchObject({ allowed: false, reason: 'invalid-recruit-gift' });
    expect(
      evaluateBattleCommand(state, { kind: 'recruit', itemId: 'aomori-ringo' }, D, context()),
    ).toMatchObject({
      allowed: true,
      resolvedTargets: [{ side: 'enemy', combatantId: state.enemy.id }],
      costs: [{ kind: 'item', itemId: 'aomori-ringo', amount: 1 }],
    });
  });

  it('所持中の贈り物による勧誘可否は敵の定義を一度だけ取得する', async () => {
    const state = await setup();
    state.ally.items = { 'aomori-ringo': 1 };
    const monsters = new Map(D.monsters);
    const get = vi.spyOn(monsters, 'get');
    const commands = (over: Partial<BattleCommandEvaluationContext> = {}) =>
      buildCommandOptions({ state, deps: { ...D, monsters }, context: context(over) });

    expect(commands()).toContainEqual({ kind: 'recruit', disabled: false, glow: true });
    expect(get).toHaveBeenCalledExactlyOnceWith(state.enemy.refId);

    delete state.ally.items['aomori-ringo'];
    get.mockClear();
    expect(commands().some(({ kind }) => kind === 'recruit')).toBe(false);
    expect(get).toHaveBeenCalledExactlyOnceWith(state.enemy.refId);

    get.mockClear();
    expect(commands({ storyCompanionUnlocked: false }).some(({ kind }) => kind === 'recruit')).toBe(false);
    expect(get).not.toHaveBeenCalled();
  });

  it('ボス・仲間化不可・撃破済みの敵をそれぞれ拒否する', async () => {
    const boss = await setup();
    boss.isBossBattle = true;
    boss.ruleset = resolveBattleRuleset({ isBossBattle: true });
    expect(evaluateBattleCommand(boss, { kind: 'recruit' }, D, context())).toMatchObject({
      allowed: false,
      reason: 'boss-recruit-blocked',
    });

    const unavailable = await setup();
    const monster = D.monsters.get(unavailable.enemy.refId)!;
    const noRecruitDeps: BattleDeps = {
      ...D,
      monsters: new Map(D.monsters).set(monster.id, { ...monster, recruitRate: 0 }),
    };
    expect(evaluateBattleCommand(unavailable, { kind: 'recruit' }, noRecruitDeps, context())).toMatchObject({
      allowed: false,
      reason: 'enemy-not-recruitable',
    });

    unavailable.enemy.hp = 0;
    expect(evaluateBattleCommand(unavailable, { kind: 'recruit' }, D, context())).toMatchObject({
      allowed: false,
      reason: 'enemy-unavailable',
    });
  });

  it('戦闘終了後と主人公行動不能を拒否し、wait だけは進められる', async () => {
    const state = await setup();
    state.ally.hero.hp = 0;
    expect(evaluateBattleCommand(state, { kind: 'attack' }, D, context())).toMatchObject({
      allowed: false,
      reason: 'hero-unavailable',
    });
    expect(evaluateBattleCommand(state, { kind: 'wait' }, D, context())).toMatchObject({
      allowed: true,
      consumesTurn: true,
    });
    state.outcome = 'victory';
    expect(evaluateBattleCommand(state, { kind: 'wait' }, D, context())).toMatchObject({
      allowed: false,
      reason: 'battle-over',
    });
  });
});

describe('HUD と engine の評価共有', () => {
  it('必殺技 option と act が同じゲージ不足理由を使う', async () => {
    const state = await setup();
    const questionSkillKeys = new Set(['hero:sk-tashizan-giri', 'hero:sk-kuku-rush']);
    const ctx = context({ phase: 'selection', questionSkillKeys });
    const options = buildSkillOptions({
      state,
      deps: D,
      context: () => ctx,
      queryFor: (skill) => ({ subject: skill.subject, gradeRange: skill.gradeRange }),
      nameOf: (id) => id,
      preparingLabel: 'じゅんびちゅう',
    });
    const option = options.find((entry) => entry.id === 'sk-kuku-rush');
    const execution = act(
      state,
      { kind: 'skill', skillId: 'sk-kuku-rush', result: { score: 1, timeMs: 1, attempts: 1 } },
      D,
      ctx,
    );

    expect(option).toMatchObject({ disabled: true, blockReason: 'insufficient-gauge' });
    expect(execution.evaluation.reason).toBe(option?.blockReason);
  });

  it('技一覧の表示用にオトモを一度だけ検索し、各自の残りMPを使う', async () => {
    const state = await setup();
    const companion = state.ally.monsters[0]!;
    const shared = 'sk-tashizan-giri';
    companion.skills = [shared, 'sk-hinoko'];
    companion.skillMp = { [shared]: 1, 'sk-hinoko': 2 };
    state.ally.hero.skillMp = { [shared]: 3 };
    const find = vi.spyOn(state.ally.monsters, 'find');

    const options = buildSkillOptions({
      state,
      deps: D,
      context: () => context(),
      queryFor: (skill) => ({ subject: skill.subject, gradeRange: skill.gradeRange }),
      nameOf: (id) => id,
      preparingLabel: '',
    });

    expect(options.filter(({ id }) => id === shared).map(({ mp }) => mp)).toEqual([3, 1]);
    expect(options.find(({ id }) => id === 'sk-hinoko')?.mp).toBe(2);
    // 技の列挙で1回、オトモの2技の使用可否で各1回、表示用で1回。
    expect(find).toHaveBeenCalledTimes(4);
  });

  it('一覧ごとに技補正を一巡だけ行い、一覧表示後に外した技は実行できない', async () => {
    const state = await setup(false);
    const heroSkill = vi.fn((skill) => skill);
    const deps = { ...D, heroSkill };
    const ctx = context();
    const entries = battleSkills(state, deps);
    const expectedCalls = heroSkill.mock.calls.length;
    heroSkill.mockClear();

    buildCommandOptions({ state, deps, context: ctx });
    expect(heroSkill).toHaveBeenCalledTimes(expectedCalls);
    heroSkill.mockClear();

    const options = buildSkillOptions({
      state,
      deps,
      context: () => ctx,
      queryFor: (skill) => ({ subject: skill.subject, gradeRange: skill.gradeRange }),
      nameOf: (id) => id,
      preparingLabel: '',
    });
    expect(options).toHaveLength(entries.length);
    expect(heroSkill).toHaveBeenCalledTimes(expectedCalls);
    const skillId = 'sk-tashizan-giri';
    expect(options.find((option) => option.id === skillId)?.disabled).toBe(false);

    state.ally.hero.skills = state.ally.hero.skills.filter((id) => id !== skillId);
    const input = structuredClone(state);
    const actual = act(
      state,
      { kind: 'skill', skillId, result: { score: 1, timeMs: 1, attempts: 1 } },
      deps,
      ctx,
    );
    expect(actual.evaluation.reason).toBe('skill-unavailable');
    expect(actual.state).toEqual(input);
  });

  it('1・2年は国算生活の3教科、3年以降は理社英のゲージも表示する', async () => {
    const state = await setup();
    const c = await content();
    state.player.subjectGauges.seikatsu = 45;
    for (const grade of [1, 2]) {
      const gauges = buildGaugeViews(state, D, c, [], grade);
      expect(gauges.map((gauge) => gauge.subject)).toEqual(['kokugo', 'sansu', 'seikatsu']);
      expect(gauges[2]?.value).toBe(45);
    }
    for (const grade of [3, 6]) {
      expect(buildGaugeViews(state, D, c, [], grade).map((gauge) => gauge.subject)).toEqual([
        'kokugo',
        'sansu',
        'rika',
        'shakai',
        'eigo',
      ]);
    }
    state.ally.hero.skills.push('sk-happa-tobashi');
    const upperWithLife = buildGaugeViews(state, D, c, [], 3);
    expect(upperWithLife).toHaveLength(6);
    expect(upperWithLife.find((gauge) => gauge.subject === 'seikatsu')?.value).toBe(45);
  });

  it('教科ゲージの目盛りを技の一走査で作り、必要量の初出順を保つ', async () => {
    const state = await setup(false);
    const c = await content();
    const subjectReads = vi.fn();
    const skills = new Map(D.skills);
    const base = D.skills.get('sk-kuku-rush')!;
    const entries = [
      ['sansu', 50],
      ['sansu', 25],
      ['sansu', 50],
      ['kokugo', 0],
      ['kokugo', 25],
      ['seikatsu', 0],
    ] as const;
    state.ally.hero.skillLoadoutActive = true;
    state.ally.hero.skills = entries.map(([subject, costGauge], index) => {
      const id = `gauge-test-${index}`;
      skills.set(id, {
        ...base,
        id,
        costGauge,
        get subject() {
          subjectReads();
          return subject;
        },
      });
      return id;
    });
    const battleDeps = { ...D, skills };
    battleSkills(state, battleDeps);
    const setupReads = subjectReads.mock.calls.length;
    subjectReads.mockClear();

    const gauges = buildGaugeViews(state, battleDeps, c, [], 1);
    expect(subjectReads.mock.calls.length - setupReads).toBe(entries.length);
    expect(gauges.map(({ marks }) => marks)).toEqual([[25], [50, 25], []]);
    const upper = buildGaugeViews(state, battleDeps, c, [], 3);
    expect(upper.find(({ subject }) => subject === 'seikatsu')?.marks).toEqual([]);
  });

  it('通常技のチャージ表示が回答評価の範囲とオトモ補正を反映する', async () => {
    const state = await setup();
    let chargeReads = 0;
    const deps = {
      ...D,
      settings: {
        ...D.settings,
        subjectGauge: {
          ...D.settings.subjectGauge,
          get charge() {
            chargeReads++;
            return { perfect: 33, good: 17, weak: 9, miss: 17 };
          },
        },
      },
    };
    const options = () =>
      buildSkillOptions({
        state,
        deps,
        context: () => context(),
        queryFor: (skill) => ({ subject: skill.subject, gradeRange: skill.gradeRange }),
        nameOf: (id) => id,
        preparingLabel: 'じゅんびちゅう',
      });
    state.companion = null;
    expect(options().find((skill) => skill.id === 'sk-tashizan-giri')?.chargeGain).toEqual([9, 33]);
    expect(chargeReads).toBe(1);
    state.companion = {
      id: 'pal',
      name: 'オトモ',
      activeSkill: null,
      passiveSkill: { kind: 'gaugeBoost', subject: 'sansu', mult: 1.5 },
    };
    expect(options().find((skill) => skill.id === 'sk-tashizan-giri')?.chargeGain).toEqual([14, 50]);
    state.companion.passiveSkill!.subject = 'kokugo';
    expect(options().find((skill) => skill.id === 'sk-tashizan-giri')?.chargeGain).toEqual([9, 33]);
  });

  it('交代できる仲間が見つかった後は残りの控えを評価しない', async () => {
    const state = await setup();
    const active = state.ally.monsters[0]!;
    const reserve = { ...active, id: 'reserve' };
    const last = { ...active, id: 'last' };
    const readHp = vi.fn(() => 0);
    Object.defineProperty(last, 'hp', { get: readHp });
    state.ally.monsters.push(reserve, last);
    state.ally.activeMonsterIndex = 0;
    const command = () =>
      buildCommandOptions({ state, deps: D, context: context() }).find(({ kind }) => kind === 'swap');

    expect(command()).toEqual({ kind: 'swap', disabled: false });
    expect(readHp).not.toHaveBeenCalled();

    reserve.hp = 0;
    expect(command()).toEqual({ kind: 'swap', disabled: true, blockReason: 'already-active' });
    expect(readHp).toHaveBeenCalledOnce();
  });

  it('item・swap・親 command も evaluator の理由を保持する', async () => {
    const state = await setup();
    state.isBossBattle = true;
    state.ruleset = resolveBattleRuleset({ isBossBattle: true });
    const ctx = context({ phase: 'selection' });
    const items = buildItemOptions(state, await content(), ctx);
    const swaps = buildSwapOptions(state, D, ctx);
    const commands = buildCommandOptions({ state, deps: D, context: ctx });

    expect(items.find((item) => item.id === 'common-musubi-dama')).toMatchObject({
      disabled: true,
      blockReason: 'boss-recruit-blocked',
    });
    expect(swaps[0]).toMatchObject({ disabled: true, blockReason: 'already-active' });
    expect(commands.find((command) => command.kind === 'flee')).toMatchObject({
      disabled: true,
      blockReason: 'boss-flee-blocked',
    });
  });
});

it('技のMPを使用者ごとに1ずつ消費し、0なら行動せず拒否する', async () => {
  const state = await setup();
  state.enemy.hp = 99999;
  state.enemy.stats.hp = 99999;
  state.ally.hero.skillMp = { 'sk-tashizan-giri': 1 };
  const command = {
    kind: 'skill',
    skillId: 'sk-tashizan-giri',
    result: { score: 1, timeMs: 1, attempts: 1 },
  } as const;
  const first = act(state, command, D, context());
  expect(first.state.ally.hero.skillMp?.['sk-tashizan-giri']).toBe(0);
  expect(state.ally.hero.skillMp?.['sk-tashizan-giri']).toBe(1);
  const second = act(first.state, command, D, context());
  expect(second.evaluation.reason).toBe('insufficient-skill-mp');
  expect(second.state.turn).toBe(first.state.turn);
});

it('MP回復の対象を一度だけ選び、選んだ対象を評価結果に使う', async () => {
  const state = await setup(false);
  const hero = state.ally.hero;
  hero.skills = ['sk-tashizan-giri'];
  hero.skillLoadoutActive = true;
  hero.skillMp = { 'sk-tashizan-giri': 0 };
  hero.mp = hero.stats.mp;
  state.ally.items['common-mana-shizuku'] = 1;
  const scan = vi.spyOn(hero.skills, 'some');

  const evaluated = evaluateBattleCommand(state, { kind: 'item', itemId: 'common-mana-shizuku' }, D);

  expect(evaluated.allowed).toBe(true);
  expect(evaluated.resolvedTargets).toEqual([{ side: 'ally', combatantId: hero.id }]);
  expect(scan).toHaveBeenCalledTimes(2);
});

it('戦闘で使えない技のMP残量より、オトモの編成中の技を優先して回復する', async () => {
  const state = await setup();
  const hero = state.ally.hero;
  const companion = state.ally.monsters[0]!;
  hero.skills = ['sk-kuku-rush'];
  hero.skillLoadoutActive = true;
  hero.skillMp = { 'sk-tashizan-giri': 0 };
  state.ally.items['common-mana-shizuku'] = 1;
  const command = { kind: 'item', itemId: 'common-mana-shizuku' } as const;

  expect(evaluateBattleCommand(state, command, D, context()).reason).toBe('item-no-effect');

  companion.skillMp = { 'sk-hinoko': 0 };
  const result = act(state, command, D, context());
  expect(result.evaluation.resolvedTargets).toEqual([
    { side: 'ally', combatantId: companion.id, monsterIndex: 0 },
  ]);
  expect(result.state.ally.hero.skillMp?.['sk-tashizan-giri']).toBe(0);
  expect(result.state.ally.monsters[0]?.skillMp?.['sk-hinoko']).toBeGreaterThan(0);
  expect(result.state.ally.items['common-mana-shizuku']).toBe(0);
});

it('全ての技のMPがなくても基本攻撃で戦闘を続けられる', async () => {
  const state = await setup(false);
  state.ally.hero.skills = ['sk-tashizan-giri'];
  state.ally.hero.skillLoadoutActive = true;
  state.ally.hero.skillMp = { 'sk-tashizan-giri': 0 };
  const options = buildCommandOptions({ state, deps: D, context: context() });
  expect(options[0]).toMatchObject({ kind: 'attack', disabled: false });
});

it('使用可能な技が見つかると通常攻撃への切り替え用にMPを再取得しない', async () => {
  const state = await setup(false);
  const hero = state.ally.hero;
  hero.skills = ['sk-tashizan-giri', 'sk-kuku-rush'];
  hero.skillLoadoutActive = true;
  state.player.subjectGauges.sansu = 100;
  const readMp = vi.fn(() => ({ 'sk-tashizan-giri': 0, 'sk-kuku-rush': 1 }));
  Object.defineProperty(hero, 'skillMp', { get: readMp });
  const command = buildCommandOptions({ state, deps: D, context: context() })[0];

  expect(command).toMatchObject({ kind: 'skill', disabled: false });
  expect(readMp).toHaveBeenCalledTimes(2);
});

it('ボス戦で技のMPとゲージが足りず他の行動もない場合は通常攻撃できる', async () => {
  const state = await setup(false);
  state.ally.hero.skillLoadoutActive = true;
  state.ally.hero.skillMp = { 'sk-tashizan-giri': 0, 'sk-kuku-rush': 1 };
  state.ally.items = {};
  state.isBossBattle = true;
  state.ruleset = resolveBattleRuleset({ isBossBattle: true });
  const questionSkillKeys = new Set(['hero:sk-tashizan-giri', 'hero:sk-kuku-rush']);
  const options = () =>
    buildCommandOptions({ state, deps: D, context: context({ phase: 'selection', questionSkillKeys }) });

  expect(
    options()
      .filter((option) => !option.disabled)
      .map(({ kind }) => kind),
  ).toEqual(['attack']);
  state.player.subjectGauges.sansu = 50;
  expect(options()[0]).toMatchObject({ kind: 'skill', disabled: false });
  state.player.subjectGauges.sansu = 0;
  questionSkillKeys.delete('hero:sk-kuku-rush');
  expect(options()[0]).toMatchObject({ kind: 'skill', disabled: true });
});

it('オトモの自動行動が先に最後のMPを使った場合、選んだ技を二重発動しない', async () => {
  const state = await setup();
  const monster = state.ally.monsters[0]!;
  monster.skills = ['sk-tashizan-giri'];
  monster.skillMp = { 'sk-tashizan-giri': 1 };
  monster.stats.spd = 999;
  state.ally.hero.stats.spd = 1;
  state.enemy.stats.spd = 0;
  state.enemy.hp = 99999;
  state.enemy.stats.hp = 99999;
  const result = act(
    state,
    {
      kind: 'skill',
      skillId: 'sk-tashizan-giri',
      actorId: monster.id,
      result: { score: 1, timeMs: 1, attempts: 1 },
    },
    D,
    context(),
  );
  expect(result.state.ally.monsters[0]!.skillMp?.['sk-tashizan-giri']).toBe(0);
  expect(
    result.events.filter((event) => event.t === 'act' && event.skillId === 'sk-tashizan-giri'),
  ).toHaveLength(1);
});

it('敵に先に倒されたオトモの技は発動せず、MPも消費しない', async () => {
  const state = await setup();
  const monster = state.ally.monsters[0]!;
  monster.hp = 1;
  monster.skills = ['sk-tashizan-giri'];
  monster.skillMp = { 'sk-tashizan-giri': 1 };
  state.enemy.stats.spd = 999;
  state.enemy.skills = [];
  const result = act(
    state,
    {
      kind: 'skill',
      skillId: 'sk-tashizan-giri',
      actorId: monster.id,
      result: { score: 1, timeMs: 1, attempts: 1 },
    },
    D,
    context(),
  );

  expect(result.evaluation.allowed).toBe(true);
  expect(result.state.ally.monsters[0]!.hp).toBe(0);
  expect(result.state.ally.monsters[0]!.skillMp?.['sk-tashizan-giri']).toBe(1);
  expect(result.events.some((event) => event.t === 'act' && event.actorId === monster.id)).toBe(false);
  expect(result.state.turn).toBe(state.turn + 1);
});

it.each(['pal', 'hero'])('オトモが先に倒れたターンに %s のチャージ技を正しく解決する', async (actorId) => {
  const state = await setup();
  const skillId = 'sk-kuku-rush';
  const monster = state.ally.monsters[0]!;
  monster.hp = 1;
  monster.skills = [skillId];
  monster.skillMp = { [skillId]: 2 };
  state.ally.hero.skillMp = { [skillId]: 2 };
  state.ally.monsters.push(makeMonster((await content()).monsters.get('aomori-ringoron')!, 3, 'reserve'));
  state.player.subjectGauges.sansu = D.skills.get(skillId)!.costGauge;
  state.enemy.hp = state.enemy.stats.hp = 9999;
  state.enemy.stats.spd = 999;
  state.enemy.skills = [];
  const result = act(
    state,
    { kind: 'skill', skillId, actorId, result: { score: 1, timeMs: 1, attempts: 1 } },
    D,
    context(),
  );

  expect(result.evaluation.allowed).toBe(true);
  expect(result.state.ally.monsters[0]!.hp).toBe(0);
  expect(result.state.companion?.id).toBe('reserve');
  expect(result.state.ally.monsters[0]!.skillMp?.[skillId]).toBe(2);
  expect(result.events.filter((event) => event.t === 'act' && event.side === 'ally')).toEqual(
    actorId === 'hero' ? [expect.objectContaining({ actorId, skillId })] : [],
  );
  expect(result.events.filter((event) => event.t === 'gaugeUse')).toHaveLength(actorId === 'hero' ? 1 : 0);
  if (actorId === 'pal') {
    expect(result.state.player.subjectGauges.sansu).toBe(state.player.subjectGauges.sansu);
    expect(result.state.enemy.hp).toBe(state.enemy.hp);
  }
});
