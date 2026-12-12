import { beforeAll, describe, expect, it, vi } from 'vitest';
import { content, deps } from './helpers';
import {
  act,
  battleSkills,
  createBattle,
  isHeroReady,
  makeCompanion,
  replay,
  type BattleDeps,
} from '../../src/core/battle/engine';
import { makeHero, makeMonster, makeParty, statsAtLevel } from '../../src/core/battle/factory';
import {
  answeredAttackMultiplier,
  comboBonus,
  computeDamage,
  critChance,
  recruitChance,
  scoreBand,
  scoreMultiplier,
} from '../../src/core/battle/damage';
import { createRng } from '../../src/core/rng';
import { resolveBattleSkillTargets, weakestAlly } from '../../src/core/battle/commandEvaluation';
import { resolveCompanionAction, resolveEnemyTurn, resolveHit } from '../../src/core/battle/actionResolver';
import { resolveBattleRuleset } from '../../src/core/battle/ruleset';
import type { Skill } from '../../src/core/content/schemas';
import type { ActionResult, BattleEvent, BattleState, Combatant, Command } from '../../src/core/battle/types';
import { battleItemAvailability, buildItemOptions } from '../../src/scenes/battle/hudViews';

let D: BattleDeps;
beforeAll(async () => {
  D = await deps();
});

it.each([
  [1, 6000, 2],
  [1, 6001, 1.5],
  [1, 10000, 1.5],
  [1, 10001, 1.2],
  [1, 14000, 1.2],
  [1, 14001, 1],
  [1, 18000, 1],
  [1, 19999, 1],
  [0, 10, 0.55],
  [0, 20000, 0.55],
  [0.5, 19000, 1.2],
])('残り時間による攻撃倍率: score=%s time=%s → %s', (score, timeMs, multiplier) => {
  expect(answeredAttackMultiplier({ score, timeMs, timeLimitMs: 20000 }, D.settings)).toBe(multiplier);
});

it('制限なしと旧セーブの攻撃倍率は正解スコアから決まる', () => {
  expect(answeredAttackMultiplier({ score: 1, timeMs: 19000 }, D.settings)).toBe(2);
  expect(answeredAttackMultiplier({ score: 1, timeMs: 19000, timeLimitMs: 0 }, D.settings)).toBe(2);
});

const R = (score: number): ActionResult => ({ score, timeMs: 3000, attempts: 1 });

async function setup(
  opts: {
    level?: number;
    enemyId?: string;
    enemyLevel?: number;
    withMonster?: boolean;
    seed?: string;
    skills?: string[];
    def?: BattleDeps;
  } = {},
) {
  const c = await content();
  const hero = makeHero(
    {
      name: 'ハル',
      level: opts.level ?? 5,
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
      growth: { hp: 6, mp: 2, atk: 1.5, def: 1.2, spd: 1.0, wis: 1.0 },
      skills: opts.skills ?? ['sk-tashizan-giri', 'sk-shiraberu', 'sk-kanji-barrier'],
      equipment: {},
    },
    c.items,
    c.sets,
  );
  const enemyDef = c.monsters.get(opts.enemyId ?? 'aomori-ringoron')!;
  const enemy = makeMonster(enemyDef, opts.enemyLevel ?? 3, 'enemy');
  const mons = opts.withMonster ? [makeMonster(c.monsters.get('aomori-nebutan')!, 4, 'pal')] : [];
  const party = makeParty(hero, mons, { 'aomori-ringo': 2 });
  const state = createBattle({ ally: party, enemy, seed: opts.seed ?? 'test-seed' }, opts.def ?? D);
  return { state, c };
}

const toughen = <T extends Combatant>(x: T): T => ({ ...x, hp: 9999, stats: { ...x.stats, hp: 9999 } });

/** テスト中に 決着しないよう、敵も味方も HP を大きく */
function tough(s: BattleState): BattleState {
  return {
    ...s,
    enemy: toughen(s.enemy),
    ally: { ...s.ally, hero: toughen(s.ally.hero), monsters: s.ally.monsters.map(toughen) },
  };
}

/** n ターン すすめる（主人公は たたかう） */
function turns(s: BattleState, n: number, def: BattleDeps = D): BattleState {
  let cur = s;
  for (let i = 0; i < n && cur.outcome === 'ongoing'; i++) cur = act(cur, { kind: 'attack' }, def).state;
  return cur;
}

function withSkills(extra: Skill[]): BattleDeps {
  return { ...D, skills: new Map([...D.skills, ...extra.map((s) => [s.id, s] as const)]) };
}

const testSkill = (over: Partial<Skill>): Skill => ({
  id: 'sk-test',
  name: 'テスト',
  subject: 'kokugo',
  gradeRange: [1, 1],
  power: 100,
  element: 'none',
  mp: 0,
  gauge: 1,
  costGauge: 0,
  effect: 'damage',
  ...over,
});

describe('ダメージ計算（BaseDamage × ScoreMultiplier × ComboBonus × ElementMultiplier）', () => {
  it('仲間本人の属性付き攻撃技だけに一致倍率を掛け、相性と乱数を維持する', async () => {
    const { state } = await setup({ withMonster: true });
    const monster = { ...state.ally.monsters[0]!, element: 'hino' as const };
    const skill = testSkill({ element: 'hino', power: 200 });
    const hit = (attacker: Combatant, side: 'ally' | 'enemy', usedSkill: Skill | null) => {
      const events: BattleEvent[] = [];
      const target = { ...state.enemy, element: 'mori' as const, hp: 9999 };
      resolveHit(
        state,
        D,
        { ...createRng('element-match'), int: () => 100, chance: () => false },
        events,
        { actionId: 'turn:1:action:1' },
        {
          attacker,
          defender: target,
          side,
          skill: usedSkill,
          score: null,
        },
      );
      const event = events.find((event) => event.t === 'damage');
      if (!event || event.t !== 'damage') throw new Error('damage event missing');
      return event;
    };
    const matched = hit(monster, 'enemy', skill);
    const unmatched = hit({ ...monster, element: 'mizu' }, 'enemy', skill);
    expect(matched.amount).toBe(Math.floor(unmatched.amount * 1.5));
    expect(matched.elementMult).toBe(unmatched.elementMult);
    expect(hit({ ...monster, isHero: true }, 'enemy', skill).amount).toBe(unmatched.amount);
    expect(hit(monster, 'ally', skill).amount).toBe(unmatched.amount);
    expect(hit({ ...monster, element: 'none' }, 'enemy', { ...skill, element: 'none' }).amount).toBe(
      hit({ ...monster, element: 'mizu' }, 'enemy', { ...skill, element: 'none' }).amount,
    );
    expect(hit(monster, 'enemy', null).amount).toBe(hit({ ...monster, isHero: true }, 'enemy', null).amount);
  });

  it('主人公はLv101以降もダメージ式のレベル係数をLv100で止める', async () => {
    const { state } = await setup({ level: 100 });
    const skill = D.skills.get('sk-tashizan-giri')!;
    const damage = (level: number) =>
      computeDamage({
        attacker: { ...state.ally.hero, level },
        defender: state.enemy,
        skill,
        score: 1,
        combo: 0,
        canCrit: false,
        settings: D.settings,
        elements: D.elements,
        rng: createRng('post-100-level-factor'),
      }).amount;

    expect(damage(200)).toBe(damage(100));
  });

  it('Lv100までの能力値は同じで、Lv101以降の全成長を25%にする', () => {
    const stats = (value: number) => ({
      hp: value,
      mp: value,
      scienceAtk: value,
      humanitiesAtk: value,
      scienceDef: value,
      humanitiesDef: value,
      spd: value,
      wis: value,
    });
    const base = stats(10);
    const growth = { base: stats(4), every5: stats(8), every10: stats(12) };

    expect(statsAtLevel(base, growth, 100, 0.25)).toEqual(statsAtLevel(base, growth, 100));
    expect(statsAtLevel(base, growth, 200, 0.25)).toEqual(stats(856));
    expect(statsAtLevel(base, growth, 200)).toEqual(stats(1366));
  });
  it('score の表：1.0 = CRITICAL ×2.0 / 0.5〜0.99 = GREAT ×1.2 / 0.01〜0.49 = GOOD ×0.8 / 0 = MISS ×0.55', () => {
    expect(D.settings.scoreMultipliers).toEqual({ perfect: 2, good: 1.2, weak: 0.8, miss: 0.55 });
    const table: [number, string, number][] = [
      [1, 'perfect', 2],
      [0.99, 'good', 1.2],
      [0.5, 'good', 1.2],
      [0.49, 'weak', 0.8],
      [0.01, 'weak', 0.8],
      [0, 'miss', 0.55],
    ];
    for (const [score, band, mult] of table) {
      expect(scoreBand(score)).toBe(band);
      expect(scoreMultiplier(score, D.settings)).toBe(mult);
    }
  });

  it('実戦の攻撃に回答時間を適用し、チャージ技の消費と回収は同じにする', async () => {
    const initial = tough((await setup({ skills: ['sk-kuku-rush'] })).state);
    initial.player.subjectGauges.sansu = 100;
    const attack = (timeMs: number) =>
      act(
        initial,
        {
          kind: 'skill',
          skillId: 'sk-kuku-rush',
          result: { ...R(1), timeMs, timeLimitMs: 20000 },
        },
        D,
      );
    const fast = attack(2000);
    const slow = attack(19000);
    expect(fast.state.enemy.hp).toBeLessThan(slow.state.enemy.hp);
    expect(fast.state.player.subjectGauges.sansu).toBe(slow.state.player.subjectGauges.sansu);
    expect(fast.state.ally.hero.skillMp).toEqual(slow.state.ally.hero.skillMp);
    expect(fast.state.player.comboCount).toBe(slow.state.player.comboCount);
  });

  it('ポケモン型基礎式へ教材倍率と乱数を掛け、かしこさも必殺技へ反映する', async () => {
    const { state } = await setup();
    // 計算式の検証用に威力を固定し、教材データのバランス調整から独立させる。
    const sk = { ...D.skills.get('sk-tashizan-giri')!, power: 120, element: 'none' as const };
    const attacker = { ...state.ally.hero, stats: { ...state.ally.hero.stats, scienceAtk: 10, wis: 5 } };
    const defender = { ...state.enemy, stats: { ...state.enemy.stats, scienceDef: 5 } };
    const d = computeDamage({
      attacker,
      defender,
      skill: sk,
      score: 1,
      combo: 0,
      canCrit: false,
      settings: D.settings,
      elements: D.elements,
      rng: createRng('x'),
    });
    expect(d.amount).toBe(45);
    expect(d.band).toBe('perfect');
  });

  it('score が高いほど威力が上がり、score 0 でも 0 にならない', async () => {
    const { state } = await setup();
    const sk = D.skills.get('sk-tashizan-giri')!;
    const dmg = (score: number) =>
      computeDamage({
        attacker: state.ally.hero,
        defender: state.enemy,
        skill: sk,
        score,
        combo: 0,
        canCrit: false,
        settings: D.settings,
        elements: D.elements,
        rng: createRng('fixed'),
      }).amount;
    expect(dmg(1)).toBeGreaterThan(dmg(0.7));
    expect(dmg(0.7)).toBeGreaterThan(dmg(0.2));
    expect(dmg(0.2)).toBeGreaterThan(dmg(0));
    expect(dmg(0)).toBeGreaterThanOrEqual(1);
  });

  it('ComboBonus は 1 コンボ +5%、最大 +50%', () => {
    expect(comboBonus(0, D.settings)).toBe(1);
    expect(comboBonus(1, D.settings)).toBeCloseTo(1.05);
    expect(comboBonus(4, D.settings)).toBeCloseTo(1.2);
    expect(comboBonus(10, D.settings)).toBeCloseTo(1.5);
    expect(comboBonus(30, D.settings)).toBeCloseTo(1.5);
  });

  it('コンボで かいしん率が 上がる（上限あり）', () => {
    const c = D.settings.combo;
    expect(critChance(0, D.settings)).toBe(c.critBase);
    expect(critChance(5, D.settings)).toBeGreaterThan(critChance(0, D.settings));
    expect(critChance(100, D.settings)).toBe(c.critMax);
  });

  it('コンボが 長いほど 同じ 必殺技の ダメージが 上がる', async () => {
    const { state } = await setup();
    const sk = D.skills.get('sk-tashizan-giri')!;
    const dmg = (combo: number) =>
      computeDamage({
        attacker: state.ally.hero,
        defender: state.enemy,
        skill: sk,
        score: 1,
        combo,
        canCrit: false,
        settings: D.settings,
        elements: D.elements,
        rng: createRng('c'),
      }).amount;
    expect(dmg(5)).toBeGreaterThan(dmg(0));
    expect(dmg(10)).toBe(dmg(20));
  });

  it('属性相性がかかる（ヒノ → モリ は 2倍）', async () => {
    const { state } = await setup();
    const run = (id: string) =>
      computeDamage({
        attacker: state.ally.hero,
        defender: state.enemy,
        skill: D.skills.get(id)!,
        score: 1,
        combo: 0,
        canCrit: false,
        settings: D.settings,
        elements: D.elements,
        rng: createRng('k'),
      });
    const f = run('sk-hono-no-mai'); // hino
    const n = run('sk-tashizan-giri'); // mizu
    expect(f.elementMult).toBe(2);
    expect(n.elementMult).toBe(0.5);
    expect(f.amount).toBeGreaterThan(n.amount);
  });

  it('旧セーブの弱点発見状態はダメージを増やさない', async () => {
    const { state } = await setup();
    const run = (defender: Combatant) =>
      computeDamage({
        attacker: state.ally.hero,
        defender,
        skill: D.skills.get('sk-hono-no-mai')!,
        score: 1,
        combo: 0,
        canCrit: false,
        settings: D.settings,
        elements: D.elements,
        rng: createRng('z'),
      });
    const before = run(state.enemy);
    const after = run({ ...state.enemy, weaknessRevealed: true });
    expect(before.weaknessHit).toBe(false);
    expect(after.weaknessHit).toBe(false);
    expect(after.amount).toBe(before.amount);
  });
});

describe('ターンの すすみかた（優先度 → すばやさ → 同速抽選）', () => {
  it('はじめは ターン 1 で、主人公は すぐ 動ける', async () => {
    const { state } = await setup();
    expect(state.turn).toBe(1);
    expect(isHeroReady(state)).toBe(true);
  });

  it('1 回の コマンドで 主人公 → オトモ → てき が 1 回ずつ 動き、ターンが 1 ふえる', async () => {
    const { state } = await setup({ withMonster: true });
    const r = act(tough(state), { kind: 'attack' }, D);
    const actors = r.events.filter((e) => e.t === 'act').map((e) => (e.t === 'act' ? e.actorId : ''));
    expect(actors).toEqual(['hero', 'pal', 'enemy']);
    expect(r.events[0]?.t).toBe('turnStart');
    expect(r.state.turn).toBe(2);
  });

  it('オトモが いなければ 主人公 → てき', async () => {
    const { state } = await setup();
    const r = act(tough(state), { kind: 'attack' }, D);
    const actors = r.events.filter((e) => e.t === 'act').map((e) => (e.t === 'act' ? e.actorId : ''));
    expect(actors).toEqual(['hero', 'enemy']);
  });

  it('敵先攻・味方先攻とも、actイベントを計算した行動順で返す', async () => {
    const { state } = await setup({ withMonster: true });
    const ordered = (heroSpeed: number, companionSpeed: number, enemySpeed: number) => {
      const battle = tough(state);
      battle.ally.hero.stats.spd = heroSpeed;
      battle.ally.monsters[0]!.stats.spd = companionSpeed;
      battle.enemy.stats.spd = enemySpeed;
      return act(battle, { kind: 'attack' }, D)
        .events.filter((event) => event.t === 'act')
        .map((event) => (event.t === 'act' ? event.actorId : ''));
    };

    expect(ordered(10, 20, 30)).toEqual(['enemy', 'pal', 'hero']);
    expect(ordered(30, 20, 10)).toEqual(['hero', 'pal', 'enemy']);
  });

  it('敵は 1 ターンに 1 回だけ 動く（ボスの フェーズでも ふえない）', async () => {
    const { state } = await setup({ level: 40, enemyId: 'iwate-boss-konjiki-no-tora', enemyLevel: 5 });
    const half: BattleState = {
      ...tough(state),
      ally: {
        ...state.ally,
        hero: {
          ...tough(state).ally.hero,
          stats: { ...state.ally.hero.stats, scienceAtk: 1, humanitiesAtk: 1, spd: 999 },
        },
      },
      enemy: { ...toughen(state.enemy), hp: Math.floor(state.enemy.stats.hp * 0.45) },
    };
    const r = act(half, { kind: 'attack' }, D);
    expect(r.events.some((e) => e.t === 'bossPhase')).toBe(true);
    expect(r.events.filter((e) => e.t === 'act' && e.side === 'enemy')).toHaveLength(1);
  });

  it('同じ攻撃で複数のボス形態に入ると、それぞれの属性をイベントへ記録する', async () => {
    const { state } = await setup({ level: 40, enemyId: 'tohoku-boss-rokufuyu', enemyLevel: 5 });
    const battle = tough(state);
    battle.ally.hero.stats.scienceAtk = 1;
    battle.ally.hero.stats.humanitiesAtk = 1;
    battle.ally.hero.stats.spd = 999;
    battle.enemy = toughen(battle.enemy);
    battle.enemy.hp = Math.floor(battle.enemy.stats.hp * 0.2);
    expect(
      act(battle, { kind: 'attack' }, D).events.filter((event) => event.t === 'bossPhase'),
    ).toMatchObject([
      { phaseIndex: 0, element: 'hino' },
      { phaseIndex: 1, element: 'none' },
    ]);
  });

  it('ボスを倒した一撃では、撃破後のフェーズ移行を発生させない', async () => {
    const { state } = await setup({ level: 40, enemyId: 'iwate-boss-konjiki-no-tora', enemyLevel: 5 });
    const almostDown: BattleState = { ...state, enemy: { ...state.enemy, hp: 1 } };

    const r = act(almostDown, { kind: 'attack' }, D);

    expect(r.state.outcome).toBe('victory');
    expect(r.events.some((event) => event.t === 'bossPhase')).toBe(false);
  });

  it('敵を倒したときは敵のKOだけを返し、味方KOを先に発行しない', async () => {
    const { state } = await setup();
    const almostDown: BattleState = { ...state, enemy: { ...state.enemy, hp: 1 } };
    const result = act(almostDown, { kind: 'attack' }, D);
    expect(result.state.outcome).toBe('victory');
    expect(result.events.filter((event) => event.t === 'ko')).toEqual([
      { t: 'ko', actionId: 'turn:1:action:0', side: 'enemy', targetId: state.enemy.id },
    ]);
  });

  it('コマンドが 成立しなければ ターンは すすまない（ゲージが たりない）', async () => {
    const { state } = await setup({ skills: ['sk-tashizan-giri', 'sk-kuku-rush'] });
    const r = act(state, { kind: 'skill', skillId: 'sk-kuku-rush', result: R(1) }, D);
    expect(r.events.map((e) => e.t)).toEqual(['gaugeShort']);
    expect(r.state.turn).toBe(1);
    expect(r.state.enemy.hp).toBe(state.enemy.hp);
    expect(isHeroReady(r.state)).toBe(true);
    expect(r.evaluation).toMatchObject({
      allowed: false,
      reason: 'insufficient-gauge',
      consumesTurn: false,
    });
  });

  it('ボスから にげられない ときも ターンは すすまない', async () => {
    const { state } = await setup({ enemyId: 'aomori-boss-tsugaru-no-nushi', enemyLevel: 5 });
    const boss = { ...tough(state), isBossBattle: true };
    const r = act(boss, { kind: 'flee' }, D);
    expect(r.events.some((e) => e.t === 'fleeAttempt' && !e.success)).toBe(true);
    expect(r.state.outcome).toBe('ongoing');
    expect(r.state.turn).toBe(1);
    expect(r.evaluation).toMatchObject({ allowed: false, reason: 'boss-flee-blocked' });
  });

  it('何ターンか たたかうと 味方の HP が へる（バトルは すすむ）', async () => {
    const { state } = await setup({ enemyLevel: 5 });
    const next = turns(state, 6);
    expect(next.ally.hero.hp < state.ally.hero.hp || next.outcome !== 'ongoing').toBe(true);
  });
});

describe('教科ゲージ（Subject Gauge）', () => {
  it('こたえると その教科の ゲージが たまる（できばえで 量が かわり、MISS でも 少し たまる）', async () => {
    const { state } = await setup();
    const g = D.settings.subjectGauge.charge;
    const s = tough(state);
    const perfect = act(s, { kind: 'skill', skillId: 'sk-tashizan-giri', result: R(1) }, D).state;
    const miss = act(s, { kind: 'skill', skillId: 'sk-tashizan-giri', result: R(0) }, D).state;
    expect(perfect.player.subjectGauges.sansu).toBe(g.perfect);
    expect(miss.player.subjectGauges.sansu).toBe(g.miss);
    expect(g.miss).toBeGreaterThan(0);
    expect(perfect.player.subjectGauges.kokugo).toBe(0);
  });

  it('たまった ゲージを costGauge ぶん 使って 強い 必殺技を 打つ', async () => {
    const { state } = await setup({ skills: ['sk-tashizan-giri', 'sk-kuku-rush'] });
    const s: BattleState = {
      ...tough(state),
      player: { ...state.player, subjectGauges: { ...state.player.subjectGauges, sansu: 60 } },
    };
    const r = act(s, { kind: 'skill', skillId: 'sk-kuku-rush', result: R(1) }, D);
    expect(r.events.some((e) => e.t === 'gaugeUse' && e.amount === 50 && e.value === 10)).toBe(true);
    expect(r.events.some((e) => e.t === 'damage' && e.side === 'enemy')).toBe(true);
    expect(r.state.player.subjectGauges.sansu).toBe(10 + D.settings.subjectGauge.charge.perfect);
  });

  it('打てるように なった 必殺技を 知らせる（unlocked）', async () => {
    const { state } = await setup({ skills: ['sk-tashizan-giri', 'sk-kuku-rush'] });
    const s: BattleState = {
      ...tough(state),
      player: { ...state.player, subjectGauges: { ...state.player.subjectGauges, sansu: 20 } },
    };
    const r = act(s, { kind: 'skill', skillId: 'sk-tashizan-giri', result: R(1) }, D);
    const ch = r.events.find((e) => e.t === 'gaugeCharge');
    expect(ch && ch.t === 'gaugeCharge' && ch.unlocked).toEqual(['sk-kuku-rush']);
  });

  it.each([
    { companionHp: 0, companionMp: 1, expected: [] },
    { companionHp: 99, companionMp: 0, expected: [] },
    { companionHp: 99, companionMp: 1, expected: ['sk-kuku-rush'] },
  ])(
    '技MPがない使い手のゲージ解放を案内しない (仲間HP=$companionHp、MP=$companionMp)',
    async ({ companionHp, companionMp, expected }) => {
      const { state } = await setup({ withMonster: true, skills: ['sk-tashizan-giri', 'sk-kuku-rush'] });
      const s = tough(state);
      s.player.subjectGauges.sansu = 20;
      s.ally.hero.skillMp = { 'sk-kuku-rush': 0 };
      const companion = s.ally.monsters[0]!;
      companion.skills.push('sk-kuku-rush');
      companion.hp = companionHp;
      companion.skillMp = { 'sk-kuku-rush': companionMp };

      const result = act(s, { kind: 'skill', skillId: 'sk-tashizan-giri', result: R(1) }, D);
      expect(result.events.find((event) => event.t === 'gaugeCharge')).toMatchObject({
        value: 20 + D.settings.subjectGauge.charge.perfect,
        unlocked: expected,
      });
    },
  );

  it('ゲージは 上限で 止まる', async () => {
    const { state } = await setup();
    const max = D.settings.subjectGauge.max;
    const s: BattleState = {
      ...tough(state),
      player: { ...state.player, subjectGauges: { ...state.player.subjectGauges, sansu: max - 5 } },
    };
    const r = act(s, { kind: 'skill', skillId: 'sk-tashizan-giri', result: R(1) }, D);
    expect(r.state.player.subjectGauges.sansu).toBe(max);
  });

  it('オトモの 教科は たまりやすい（パッシブ）', async () => {
    const { state } = await setup({ withMonster: true, skills: ['sk-hono-no-mai'] });
    expect(state.companion?.passiveSkill?.subject).toBe('kokugo');
    const r = act(tough(state), { kind: 'skill', skillId: 'sk-hono-no-mai', result: R(1) }, D);
    const g = D.settings.subjectGauge;
    expect(r.state.player.subjectGauges.kokugo).toBe(Math.round(g.charge.perfect * g.companionBoost));
    expect(r.events.some((e) => e.t === 'gaugeCharge' && e.boosted)).toBe(true);
  });
});

describe('コンボ＆ストリーク', () => {
  it('CRITICAL・GREAT で +1、GOOD・MISS で 0 に もどる', async () => {
    const { state } = await setup();
    let s = tough(state);
    const counts: number[] = [];
    for (const score of [1, 0.7, 0.3, 1, 0]) {
      s = act(s, { kind: 'skill', skillId: 'sk-tashizan-giri', result: R(score) }, D).state;
      counts.push(s.player.comboCount);
    }
    expect(counts).toEqual([1, 2, 0, 1, 0]);
    expect(s.player.maxCombo).toBe(2);
  });

  it('再開した戦闘で正解してもコンボ数が保存可能な上限を超えない', async () => {
    const { state } = await setup();
    const cap = Number.MAX_SAFE_INTEGER;
    const s = { ...tough(state), player: { ...state.player, comboCount: cap, maxCombo: cap } };
    const result = act(s, { kind: 'skill', skillId: 'sk-tashizan-giri', result: R(1) }, D);

    expect(result.state.player).toMatchObject({ comboCount: cap, maxCombo: cap });
    expect(result.events).toContainEqual(expect.objectContaining({ t: 'combo', count: cap }));
  });

  it('2 コンボ いじょうで combo イベント（ボーナスの 倍率つき）', async () => {
    const { state } = await setup();
    const s: BattleState = { ...tough(state), player: { ...state.player, comboCount: 3 } };
    const r = act(s, { kind: 'skill', skillId: 'sk-tashizan-giri', result: R(1) }, D);
    const e = r.events.find((x) => x.t === 'combo');
    expect(e && e.t === 'combo' && e.count).toBe(4);
    expect(e && e.t === 'combo' && e.bonus).toBeCloseTo(comboBonus(4, D.settings));
  });

  it('上限突破用の経験値差は敵の報酬に反映しない', async () => {
    const { state } = await setup({ level: 30 });
    const heroXp = Array.from({ length: 102 }, (_, level) => level * 1000);
    heroXp[100] = 200_000;
    heroXp[101] = 500_000;
    const winXp = (level: number) => {
      const battle = { ...state, enemy: { ...state.enemy, level, hp: 1 } };
      return act(battle, { kind: 'attack' }, { ...D, heroXp }).events.find((event) => event.t === 'victory')
        ?.xp;
    };
    expect(winXp(99)).toBe(94);
    expect(winXp(100)).toBe(winXp(99));
    expect(winXp(101)).toBe(winXp(99));
  });

  it('いちばん 長かった コンボで けいけんち・おかねが ふえる', async () => {
    const { state } = await setup({ level: 30 });
    const s: BattleState = {
      ...state,
      enemy: { ...state.enemy, hp: 1 },
      player: { ...state.player, maxCombo: 4 },
    };
    const r = act(s, { kind: 'attack' }, D);
    const v = r.events.find((e) => e.t === 'victory');
    const m = D.monsters.get('aomori-ringoron')!;
    expect(v && v.t === 'victory' && v.xp).toBe(Math.round(m.xp * comboBonus(4, D.settings)));
    expect(v && v.t === 'victory' && v.gold).toBe(Math.round(m.gold * comboBonus(4, D.settings)));
  });
});

describe('オトモ（Companion）', () => {
  it('火・水・木の仲間は属性に対応する教科を強化する', async () => {
    const c = await content();
    const monster = makeMonster(c.monsters.get('aomori-magurodo')!, 10, 'p');
    for (const [element, subject] of [
      ['hino', 'kokugo'],
      ['mizu', 'sansu'],
      ['mori', 'seikatsu'],
      ['tsuchi', 'shakai'],
      ['denki', 'rika'],
      ['esper', 'eigo'],
    ] as const) {
      expect(makeCompanion({ ...monster, element, subjectAffinity: 'eigo' }, D)?.passiveSkill?.subject).toBe(
        subject,
      );
    }
  });
  it('出撃中の 仲間が オトモに なる（自動わざは ゲージを 使わない いちばん 強い こうげきわざ、パッシブは その教科）', async () => {
    const c = await content();
    const taisho = makeMonster(c.monsters.get('aomori-nebuta-taisho')!, 10, 'p');
    const comp = makeCompanion(taisho, D)!;
    expect(comp.activeSkill).toBe('sk-hono-no-mai');
    expect(comp.passiveSkill?.subject).toBe('shakai');
  });

  it('オトモは 主人公の あとに 1 回 自動で こうげきする（問題なし）', async () => {
    const { state } = await setup({ withMonster: true });
    const r = act(tough(state), { kind: 'attack' }, D);
    expect(r.events.some((e) => e.t === 'act' && e.side === 'ally' && e.auto && e.actorId === 'pal')).toBe(
      true,
    );
    expect(r.state.enemy.hp).toBeLessThan(9999);
  });

  it('オトモの追撃は一度の走査で同威力の先頭技を選び、MPが尽きたら通常攻撃する', async () => {
    const { state } = await setup({ withMonster: true });
    const battle = tough(state);
    const partner = battle.ally.monsters[0]!;
    const first = testSkill({ id: 'first' });
    const second = testSkill({ id: 'second' });
    const charged = testSkill({ id: 'charged', power: 200, costGauge: 5 });
    partner.skills = ['missing', charged.id, first.id, second.id];
    partner.skillMp = { first: 1, second: 1, charged: 1 };
    const buildArray = vi.spyOn(partner.skills, 'map');
    const defs = withSkills([first, second, charged]);
    const rng = createRng('companion');
    const actOnce = () => {
      const events: BattleEvent[] = [];
      resolveCompanionAction(battle, defs, rng, events, { actionId: 'turn:1:action:0' }, partner.id);
      return events.find((event) => event.t === 'act');
    };

    expect(actOnce()).toMatchObject({ command: 'skill', skillId: first.id });
    expect(actOnce()).toMatchObject({ command: 'skill', skillId: second.id });
    expect(actOnce()).toMatchObject({ command: 'attack' });
    expect(partner.skillMp).toEqual({ first: 0, second: 0, charged: 1 });
    expect(buildArray).not.toHaveBeenCalled();
  });

  it('自動交代で出たオトモは倒れた仲間の行動を引き継がない', async () => {
    const { state, c } = await setup({ withMonster: true });
    const s = tough(state);
    const active = s.ally.monsters[0]!;
    const reserve = toughen(makeMonster(c.monsters.get('aomori-ringoron')!, 3, 'pal2'));
    active.hp = 1;
    active.stats.spd = 200;
    reserve.stats.spd = 1;
    s.ally.monsters.push(reserve);
    s.ally.hero.stats.spd = 100;
    s.enemy.stats.spd = 300;
    s.enemy.skills = [];

    const first = act(s, { kind: 'attack' }, D);
    expect(first.state.companion?.id).toBe(reserve.id);
    expect(first.events.some((event) => event.t === 'act' && event.actorId === reserve.id)).toBe(false);

    const second = act(first.state, { kind: 'attack' }, D);
    expect(second.events.flatMap((event) => (event.t === 'act' ? [event.actorId] : []))).toEqual([
      s.enemy.id,
      s.ally.hero.id,
      reserve.id,
    ]);
  });

  it('敵は 前に 立つ オトモを ねらい、たおれたら 次の 仲間が 自動で 前に 出る', async () => {
    const c = await content();
    const { state } = await setup({
      withMonster: true,
      enemyId: 'aomori-boss-tsugaru-no-nushi',
      enemyLevel: 20,
    });
    // このテストで確かめたいのは「先頭が倒れた直後の自動交代」。
    // 交代後の仲間まで高レベルボスに倒されると、3ターン後には companion が
    // null になって交代処理と全滅処理を区別できないため、控えは生存可能な HP に固定する。
    const second = toughen(makeMonster(c.monsters.get('aomori-ringoron')!, 3, 'pal2'));
    const s: BattleState = {
      ...state,
      ally: {
        ...state.ally,
        hero: toughen(state.ally.hero),
        monsters: [{ ...state.ally.monsters[0]!, hp: 1 }, second],
      },
      enemy: toughen(state.enemy),
    };
    const r = turns(s, 3);
    expect(r.ally.monsters[0]!.hp).toBe(0);
    expect(r.companion?.id).toBe('pal2');
    expect(r.ally.hero.hp).toBe(9999);
  });
});

describe('教科の 固有スキル・オトモの 必殺技', () => {
  const keys = (s: BattleState) => battleSkills(s, D).map((b) => `${b.actorId}:${b.skill.id}`);

  it('使える 必殺技：主人公の わざ → オトモの わざ → 教科の 固有スキル（わざの ある 教科だけ）', async () => {
    const { state } = await setup({ withMonster: true, skills: ['sk-tashizan-giri'] });
    expect(keys(state)).toEqual([
      'hero:sk-tashizan-giri',
      // しんか前の ネブタンは こども わざ「ひのこ」
      'pal:sk-hinoko',
      `hero:${D.settings.subjectGauge.uniqueSkills.kokugo}`,
      `hero:${D.settings.subjectGauge.uniqueSkills.sansu}`,
    ]);
  });

  it('固有スキルは ゲージ まんたんで 打てて、ゲージを ぜんぶ 使う（こたえた ぶんは また たまる）', async () => {
    const { state } = await setup({ skills: ['sk-tashizan-giri'] });
    const burst = D.settings.subjectGauge.uniqueSkills.sansu!;
    const max = D.settings.subjectGauge.max;
    const short = act(tough(state), { kind: 'skill', skillId: burst, result: R(1) }, D);
    expect(short.events.some((e) => e.t === 'gaugeShort')).toBe(true);
    const full: BattleState = {
      ...tough(state),
      player: { ...state.player, subjectGauges: { ...state.player.subjectGauges, sansu: max } },
    };
    const r = act(full, { kind: 'skill', skillId: burst, result: R(1) }, D);
    expect(r.events.some((e) => e.t === 'gaugeUse' && e.amount === max && e.value === 0)).toBe(true);
    expect(r.events.some((e) => e.t === 'damage' && e.side === 'enemy')).toBe(true);
    expect(r.state.player.subjectGauges.sansu).toBe(D.settings.subjectGauge.charge.perfect);
  });

  it('オトモの 必殺技は こたえると オトモが 使う（actorId）', async () => {
    const { state } = await setup({ withMonster: true, skills: ['sk-tashizan-giri'] });
    const r = act(tough(state), { kind: 'skill', skillId: 'sk-hinoko', result: R(1), actorId: 'pal' }, D);
    expect(r.events.some((e) => e.t === 'act' && e.actorId === 'pal' && e.skillId === 'sk-hinoko')).toBe(
      true,
    );
    expect(r.events.some((e) => e.t === 'damage' && e.side === 'enemy')).toBe(true);
    expect(r.state.player.comboCount).toBe(1);
  });

  it('使えない わざ（知らない わざ・たおれた オトモの わざ）は理由つきで拒否する', async () => {
    const { state } = await setup({ withMonster: true });
    const unknown = act(state, { kind: 'skill', skillId: 'sk-fubuki', result: R(1) }, D);
    expect(unknown.evaluation).toMatchObject({ allowed: false, reason: 'skill-unavailable' });
    expect(unknown.state.turn).toBe(state.turn);
    const down: BattleState = {
      ...state,
      ally: { ...state.ally, monsters: [{ ...state.ally.monsters[0]!, hp: 0 }] },
      companion: null,
    };
    const unavailable = act(
      down,
      { kind: 'skill', skillId: 'sk-hono-no-mai', result: R(1), actorId: 'pal' },
      D,
    );
    expect(unavailable.evaluation).toMatchObject({ allowed: false, reason: 'actor-unavailable' });
    expect(unavailable.state.turn).toBe(down.turn);
  });
});

describe('必殺技の 効果', () => {
  it('かいふく：できばえで 量が かわる', async () => {
    const def = withSkills([testSkill({ id: 'sk-test-heal', effect: 'heal', power: 0 })]);
    const { state } = await setup({ skills: ['sk-test-heal'], def });
    const hurt: BattleState = {
      ...tough(state),
      ally: { ...tough(state).ally, hero: { ...tough(state).ally.hero, hp: 1 } },
    };
    const heal = (score: number) => {
      const e = act(hurt, { kind: 'skill', skillId: 'sk-test-heal', result: R(score) }, def).events.find(
        (x) => x.t === 'heal' && x.side === 'ally',
      );
      return e && e.t === 'heal' ? e.amount : 0;
    };
    expect(heal(1)).toBeGreaterThan(heal(0.6));
    expect(heal(0)).toBeGreaterThan(0);
  });

  it('かいふく技は最大HPを超えた満額ではなく、実際に回復した量を知らせる', async () => {
    const def = withSkills([testSkill({ id: 'sk-test-heal-actual', effect: 'heal', power: 0 })]);
    const { state } = await setup({ skills: ['sk-test-heal-actual'], def });
    state.ally.hero.hp = state.ally.hero.stats.hp - 1;

    const r = act(state, { kind: 'skill', skillId: 'sk-test-heal-actual', result: R(1) }, def);
    const healed = r.events.find((event) => event.t === 'heal' && event.side === 'ally');

    expect(healed && healed.t === 'heal' ? healed.amount : 0).toBe(1);
  });

  it('まもり（party）：主人公と オトモの ぼうぎょが 上がり、settings.turns.buffTurns ターンで きれる', async () => {
    const { state } = await setup({ withMonster: true });
    const r = act(tough(state), { kind: 'skill', skillId: 'sk-kanji-barrier', result: R(1) }, D);
    const targets = r.events
      .filter((e) => e.t === 'buff' && e.side === 'ally')
      .map((e) => (e.t === 'buff' ? e.targetId : ''));
    expect(targets).toEqual(['hero', 'pal']);
    expect(r.state.ally.hero.buffs.def?.mult).toBeGreaterThan(1);
    // かけた ターンの おわりで 1 へるので、のこりは buffTurns
    expect(r.state.ally.hero.buffs.def?.turns).toBe(D.settings.turns.buffTurns);
    const later = turns(r.state, D.settings.turns.buffTurns);
    expect(later.ally.hero.buffs.def).toBeUndefined();
  });

  it('全体防御は敵の先制KO後に前へ出たオトモにかかる', async () => {
    const { state, c } = await setup({ withMonster: true });
    const s = tough(state);
    const active = s.ally.monsters[0]!;
    const reserve = makeMonster(c.monsters.get('aomori-ringoron')!, 3, 'pal2');
    active.hp = 1;
    s.ally.monsters.push(reserve);
    s.enemy.stats.spd = 999;
    s.enemy.skills = [];

    const result = act(s, { kind: 'skill', skillId: 'sk-kanji-barrier', result: R(1) }, D);
    expect(result.state.companion?.id).toBe(reserve.id);
    expect(
      result.events.find((event) => event.t === 'act' && event.actorId === s.ally.hero.id),
    ).toMatchObject({ targetIds: [s.ally.hero.id, reserve.id] });
    expect(result.state.ally.monsters[0]!.buffs.def).toBeUndefined();
    expect(result.state.ally.monsters[1]!.buffs.def?.mult).toBeGreaterThan(1);
  });

  it('status：敵は つぎの ターンを 休む（できばえで ターン数が かわる）', async () => {
    const def = withSkills([testSkill({ id: 'sk-test-stop', effect: 'status', power: 0 })]);
    const { state } = await setup({ skills: ['sk-test-stop'], def });
    const r = act(tough(state), { kind: 'skill', skillId: 'sk-test-stop', result: R(1) }, def);
    const e = r.events.find((x) => x.t === 'status');
    expect(e && e.t === 'status' && e.turns).toBe(2); // できばえ ×2.0
    // その ターンの 敵は 動けない
    expect(r.events.some((x) => x.t === 'skipTurn' && x.targetId === 'enemy')).toBe(true);
    expect(r.events.some((x) => x.t === 'act' && x.side === 'enemy')).toBe(false);
    expect(r.state.enemy.skipTurns).toBe(1);
    // つぎの ターンも 休み、その つぎから 動く
    const next = act(r.state, { kind: 'attack' }, def);
    expect(next.events.some((x) => x.t === 'skipTurn')).toBe(true);
    const after = act(next.state, { kind: 'attack' }, def);
    expect(after.events.some((x) => x.t === 'act' && x.side === 'enemy')).toBe(true);
  });

  it('旧しらべるの ID は使える理科の攻撃技として引き継ぐ', async () => {
    const { state } = await setup();
    const result = act(tough(state), { kind: 'skill', skillId: 'sk-shiraberu', result: R(1) }, D);
    expect(result.events.some((e) => e.t === 'damage' && e.side === 'enemy')).toBe(true);
    expect(result.events.some((e) => e.t === 'weaknessRevealed')).toBe(false);
  });
});

describe('コマンド', () => {
  it('回復と味方全体の対象は末尾の前衛を再検索せず決める', async () => {
    const { state } = await setup({ withMonster: true });
    const { ally } = state;
    const front = { ...ally.monsters[0]!, id: 'front', hp: 1 };
    ally.monsters.push(front);
    ally.activeMonsterIndex = 1;
    const search = vi.spyOn(ally.monsters, 'findIndex');
    const frontTarget = { side: 'ally', combatantId: 'front', monsterIndex: 1 };
    const heroTarget = { side: 'ally', combatantId: ally.hero.id };
    const skill: Skill = { ...D.skills.get('sk-kanji-barrier')!, targetType: 'party' };
    expect(weakestAlly(state)).toEqual(frontTarget);
    expect(resolveBattleSkillTargets(state, skill, front)).toEqual([heroTarget, frontTarget]);
    front.hp = 0;
    expect(weakestAlly(state)).toEqual(heroTarget);
    expect(resolveBattleSkillTargets(state, skill, ally.hero)).toEqual([heroTarget]);
    expect(search).not.toHaveBeenCalled();
  });

  it.each([
    ['通常敵', 'aomori-ringoron'],
    ['中ボス', 'aomori-midboss-nebuta-taisho'],
    ['県ボス', 'aomori-boss-tsugaru-no-nushi'],
  ])('%sでもperfect・average・missの必殺技で戦闘が進む', async (_label, enemyId) => {
    for (const score of [1, 0.65, 0]) {
      const { state } = await setup({ enemyId, enemyLevel: 5, seed: `${enemyId}:${score}` });
      const result = act(tough(state), { kind: 'skill', skillId: 'sk-tashizan-giri', result: R(score) }, D);
      expect(result.events.some((event) => event.t === 'damage' && event.side === 'enemy')).toBe(true);
      expect(result.state.turn).toBe(2);
    }
  });

  it('たたかう は問題なしで必ず成立する', async () => {
    const { state } = await setup();
    const { state: next, events } = act(state, { kind: 'attack' }, D);
    expect(events.some((e) => e.t === 'damage' && e.side === 'enemy')).toBe(true);
    expect(next.enemy.hp).toBeLessThan(state.enemy.hp);
  });

  it('MISS でも 必殺技は 成立する（行動は かならず 出る）', async () => {
    const { state } = await setup();
    const r = act(tough(state), { kind: 'skill', skillId: 'sk-tashizan-giri', result: R(0) }, D);
    const d = r.events.find((e) => e.t === 'damage');
    expect(d && d.t === 'damage' && d.scoreBand).toBe('miss');
    expect(d && d.t === 'damage' && d.amount).toBeGreaterThanOrEqual(1);
  });

  it('どうぐは HP の 割合が いちばん 低い 味方に 使う', async () => {
    const { state } = await setup({ withMonster: true });
    const s: BattleState = {
      ...tough(state),
      ally: { ...tough(state).ally, monsters: [{ ...tough(state).ally.monsters[0]!, hp: 1 }] },
    };
    const r = act(s, { kind: 'item', itemId: 'aomori-ringo' }, D);
    expect(r.events.some((e) => e.t === 'itemUsed' && e.targetId === 'pal')).toBe(true);
    expect(r.state.ally.items['aomori-ringo']).toBe(1);
  });

  it('回復どうぐは実際に回復した量を知らせる', async () => {
    const { state } = await setup();
    state.ally.hero.hp = state.ally.hero.stats.hp - 1;

    const r = act(state, { kind: 'item', itemId: 'aomori-ringo' }, D);
    const healed = r.events.find((event) => event.t === 'heal' && event.side === 'ally');

    expect(healed && healed.t === 'heal' ? healed.amount : 0).toBe(1);
  });

  it('HP・MPが満タンなら回復どうぐを表示・消費せず、ターンも進めない', async () => {
    const { state, c } = await setup();

    expect(buildItemOptions(state, c)).toEqual([]);
    const r = act(state, { kind: 'item', itemId: 'aomori-ringo' }, D);
    expect(r.state.ally.items['aomori-ringo']).toBe(2);
    expect(r.state.turn).toBe(1);
    expect(r.events).toEqual([]);
    expect(r.evaluation).toMatchObject({ allowed: false, reason: 'item-no-effect' });
  });

  it('無効な交代先を理由つきで拒否し、ターンを進めない', async () => {
    const { state } = await setup({ withMonster: true });
    const r = act(state, { kind: 'swap', monsterIndex: state.ally.activeMonsterIndex }, D);
    expect(r.evaluation).toMatchObject({ allowed: false, reason: 'already-active' });
    expect(r.state.turn).toBe(state.turn);
    expect(r.events).toEqual([]);
  });

  it('むすび玉は通常敵に表示し、ボス戦では理由つきで無効にする', async () => {
    const { state, c } = await setup();
    const item = c.items.get('common-musubi-dama')!;
    state.ally.items[item.id] = 1;
    expect(battleItemAvailability(state, item, c).disabled).toBe(false);
    state.isBossBattle = true;
    state.ruleset = resolveBattleRuleset({ isBossBattle: true });
    expect(battleItemAvailability(state, item, c)).toMatchObject({
      disabled: true,
      reason: expect.any(String),
    });
  });

  it.each([
    { previousSpeed: 120, newSpeed: 10, first: 'enemy', second: 'pal2' },
    { previousSpeed: 10, newSpeed: 120, first: 'pal2', second: 'enemy' },
  ])(
    '手動交代後は交代先の素早さで行動する ($previousSpeed → $newSpeed)',
    async ({ previousSpeed, newSpeed, first, second }) => {
      const { state, c } = await setup({ withMonster: true });
      const s = tough(state);
      const replacement = toughen(makeMonster(c.monsters.get('aomori-ringoron')!, 3, 'pal2'));
      s.ally.monsters[0]!.stats.spd = previousSpeed;
      replacement.stats.spd = newSpeed;
      s.ally.monsters.push(replacement);
      s.enemy.stats.spd = 60;
      s.enemy.skills = [];

      const result = act(s, { kind: 'swap', monsterIndex: 1 }, D);
      expect(result.state.companion?.id).toBe(replacement.id);
      expect(result.events.slice(0, 2)).toMatchObject([
        { t: 'turnStart' },
        { t: 'swap', to: replacement.id, toHp: replacement.hp },
      ]);
      expect(result.events.flatMap((event) => (event.t === 'act' ? [event.actorId] : []))).toEqual([
        first,
        second,
      ]);
    },
  );

  it('勝利で経験値・ゴールド・ドロップが返る', async () => {
    const { state } = await setup({ level: 30 });
    const weak = { ...state, enemy: { ...state.enemy, hp: 1 } };
    const { state: next, events } = act(weak, { kind: 'attack' }, D);
    const v = events.find((e) => e.t === 'victory');
    expect(next.outcome).toBe('victory');
    expect(v && v.t === 'victory' && v.xp).toBeGreaterThan(0);
  });

  it('コンボ倍率を含む勝利報酬は安全整数を超えない', async () => {
    const monster = D.monsters.get('aomori-ringoron')!;
    const def: BattleDeps = {
      ...D,
      monsters: new Map([
        ...D.monsters,
        [monster.id, { ...monster, xp: Number.MAX_SAFE_INTEGER, gold: Number.MAX_SAFE_INTEGER }],
      ]),
    };
    const { state } = await setup({ level: 30, def });
    state.enemy.hp = 1;
    state.player.maxCombo = 1;

    const r = act(state, { kind: 'attack' }, def);
    const victory = r.events.find((event) => event.t === 'victory');

    expect(victory && victory.t === 'victory' ? victory.xp : 0).toBe(Number.MAX_SAFE_INTEGER);
    expect(victory && victory.t === 'victory' ? victory.gold : 0).toBe(Number.MAX_SAFE_INTEGER);
  });
});

describe('仲間化（GDD §4.6）', () => {
  it('むすび玉は解答後に1こ消費し、成否を判定する', async () => {
    const { state } = await setup({ seed: 'musubi-dama' });
    state.ally.items['common-musubi-dama'] = 2;
    state.enemy.hp = Math.max(1, Math.floor(state.enemy.stats.hp * 0.1));

    const result = act(
      state,
      {
        kind: 'item',
        itemId: 'common-musubi-dama',
        result: R(1),
        timeLimitScale: 1,
      },
      D,
    );

    expect(result.state.ally.items['common-musubi-dama']).toBe(1);
    expect(result.events.some((event) => event.t === 'recruitAttempt')).toBe(true);
  });

  it('札で解答を間違えても、1こ消費して得点係数0.25で判定する', async () => {
    const { state } = await setup();
    const itemId = 'common-musubi-dama';
    state.ally.items[itemId] = 1;
    const result = act(state, { kind: 'item', itemId, result: R(0) }, D);
    expect(result.state.ally.items[itemId]).toBe(0);
    const fullScore = act(state, { kind: 'item', itemId, result: R(1) }, D);
    const fullChance = fullScore.events.find((event) => event.t === 'recruitAttempt')!.chance;
    const chance = result.events.find((event) => event.t === 'recruitAttempt')!.chance;
    expect(chance).toBeCloseTo(fullChance * 0.25);
    expect(chance).toBeLessThan(0.25);
  });

  it('リンゴロンには生活のふだだけが捕獲率を上げる', async () => {
    const { state } = await setup();
    state.enemy.hp = 1;
    const regular = 'common-musubi-dama';
    const matched = 'common-knowledge-talisman-seikatsu';
    const unmatched = 'common-knowledge-talisman-eigo';
    for (const itemId of [regular, matched, unmatched]) state.ally.items[itemId] = 1;
    const attempt = (itemId: string) => {
      const result = act(state, { kind: 'item', itemId, result: R(1), timeLimitScale: 1 }, D);
      expect(result.state.ally.items[itemId]).toBe(0);
      return result.events.find((event) => event.t === 'recruitAttempt')!.chance;
    };
    const base = attempt(regular);
    expect(base).toBeGreaterThan(0);
    expect(attempt(matched)).toBeCloseTo(base * 1.5);
    expect(attempt(unmatched)).toBeCloseTo(base);
  });

  it('きずなむすび玉は通常より成功率が高く、1個だけ消費する', async () => {
    const { state } = await setup({ seed: 'kizuna-musubi-dama' });
    state.ally.items['common-musubi-dama'] = 1;
    state.ally.items['common-kizuna-musubi-dama'] = 1;
    state.enemy.hp = 1;
    const normal = act(
      state,
      { kind: 'item', itemId: 'common-musubi-dama', result: R(1), timeLimitScale: 1 },
      D,
    );
    const strong = act(
      state,
      { kind: 'item', itemId: 'common-kizuna-musubi-dama', result: R(1), timeLimitScale: 1 },
      D,
    );
    const a = normal.events.find((event) => event.t === 'recruitAttempt');
    const b = strong.events.find((event) => event.t === 'recruitAttempt');
    expect(a?.t === 'recruitAttempt' && b?.t === 'recruitAttempt' && b.chance).toBeCloseTo(
      (a && a.t === 'recruitAttempt' ? a.chance : 0) * 1.5,
    );
    expect(strong.state.ally.items['common-kizuna-musubi-dama']).toBe(0);
    expect(strong.state.ally.items['common-musubi-dama']).toBe(1);
  });

  it('きずなむすび玉はボスには使えず消費しない', async () => {
    const { state } = await setup({ seed: 'kizuna-boss' });
    state.ally.items['common-kizuna-musubi-dama'] = 1;
    state.isBossBattle = true;
    state.ruleset = resolveBattleRuleset({ isBossBattle: true });
    const result = act(state, { kind: 'item', itemId: 'common-kizuna-musubi-dama', result: R(1) }, D);
    expect(result.state.ally.items['common-kizuna-musubi-dama']).toBe(1);
    expect(result.evaluation).toMatchObject({ allowed: false, reason: 'boss-recruit-blocked' });
  });

  it('むすび玉はボスや未解答では消費しない', async () => {
    const { state } = await setup({ seed: 'musubi-dama-unavailable' });
    state.ally.items['common-musubi-dama'] = 1;
    state.isBossBattle = true;
    state.ruleset = resolveBattleRuleset({ isBossBattle: true });
    const boss = act(
      state,
      { kind: 'item', itemId: 'common-musubi-dama', result: R(1), timeLimitScale: 1 },
      D,
    );
    expect(boss.state.ally.items['common-musubi-dama']).toBe(1);

    state.isBossBattle = false;
    state.ruleset = resolveBattleRuleset();
    const unanswered = act(state, { kind: 'item', itemId: 'common-musubi-dama' }, D);
    expect(unanswered.state.ally.items['common-musubi-dama']).toBe(1);
    expect(unanswered.state.turn).toBe(state.turn);
    expect(unanswered.evaluation).toMatchObject({
      allowed: false,
      reason: 'action-result-required',
    });
  });

  it('指定された特産品をあげると 1こ消費して必ず仲間になる', async () => {
    const { state } = await setup({ seed: 'recruit-gift' });
    const result = act(state, { kind: 'recruit', result: R(0), itemId: 'aomori-ringo' }, D);

    expect(result.state.outcome).toBe('recruited');
    expect(result.state.ally.items['aomori-ringo']).toBe(1);
    expect(result.events).toContainEqual({
      t: 'recruitGift',
      actionId: 'turn:1:action:0',
      targetId: state.enemy.id,
      itemId: 'aomori-ringo',
    });
  });

  it('指定と違うどうぐは仲間化に使わず消費しない', async () => {
    const { state } = await setup({ seed: 'wrong-recruit-gift' });
    const result = act(state, { kind: 'recruit', result: R(0), itemId: 'not-the-gift' }, D);

    expect(result.state.ally.items['aomori-ringo']).toBe(2);
    expect(result.events.some((event) => event.t === 'recruitGift')).toBe(false);
    expect(result.state.turn).toBe(state.turn);
    expect(result.evaluation).toMatchObject({
      allowed: false,
      reason: 'invalid-recruit-gift',
    });
  });

  it('HP が高いうちは 0%', () => {
    expect(recruitChance({ isBoss: false } as never, 0.5, 0.9, 1, D.settings)).toBe(0);
  });
  it('ボスは仲間にならない', () => {
    expect(recruitChance({ isBoss: true } as never, 0.5, 0.05, 1, D.settings)).toBe(0);
  });
  it('score 1.0 は成功率が上がる', () => {
    const low = recruitChance({ isBoss: false } as never, 0.2, 0.1, 0, D.settings);
    const high = recruitChance({ isBoss: false } as never, 0.2, 0.1, 1, D.settings);
    expect(high).toBeGreaterThan(low);
  });
  it('統計的に妥当な回数で成功する', async () => {
    let success = 0;
    for (let i = 0; i < 400; i++) {
      const { state } = await setup({ seed: `r${i}` });
      const weak = {
        ...state,
        enemy: { ...state.enemy, hp: Math.max(1, Math.floor(state.enemy.stats.hp * 0.1)) },
      };
      if (act(weak, { kind: 'recruit', result: R(1) }, D).state.outcome === 'recruited') success++;
    }
    expect(success).toBeGreaterThan(0);
    expect(success).toBeLessThan(400);
  });
});

describe('決定論性（対戦・リプレイの土台）', () => {
  const commands: Command[] = [
    { kind: 'attack' },
    { kind: 'skill', skillId: 'sk-tashizan-giri', result: R(1) },
    { kind: 'attack' },
    { kind: 'skill', skillId: 'sk-tashizan-giri', result: R(0) },
    { kind: 'attack' },
  ];

  it('同じシード・同じ コマンド列なら同じ結果', async () => {
    const a = await setup({ seed: 'arena-1', withMonster: true, enemyLevel: 8 });
    const b = await setup({ seed: 'arena-1', withMonster: true, enemyLevel: 8 });
    const ra = replay(a.state, commands, D);
    const rb = replay(b.state, commands, D);
    expect(ra.log.length).toBeGreaterThan(5);
    expect(JSON.stringify(ra.log)).toBe(JSON.stringify(rb.log));
    expect(ra.enemy.hp).toBe(rb.enemy.hp);
    expect(ra.turn).toBe(rb.turn);
  });

  it('違うシードなら結果が変わる', async () => {
    const a = await setup({ seed: 'arena-1', withMonster: true, enemyLevel: 8 });
    const b = await setup({ seed: 'arena-2', withMonster: true, enemyLevel: 8 });
    const ra = replay(a.state, commands, D);
    const rb = replay(b.state, commands, D);
    expect(JSON.stringify(ra.log)).not.toBe(JSON.stringify(rb.log));
  });
});

describe('装備とセットボーナス', () => {
  it('装備でステータスが上がる', async () => {
    const c = await content();
    const spec = {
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
      skills: [],
      equipment: {},
    };
    const sets = new Map(c.sets);
    const setScan = vi.spyOn(sets, 'values');
    const bare = makeHero(spec, c.items, sets);
    expect(setScan).not.toHaveBeenCalled();
    const armed = makeHero({ ...spec, equipment: { chest: 'aomori-ringo-no-yoroi' } }, c.items, sets);
    expect(setScan).toHaveBeenCalledTimes(1);
    expect(armed.stats.scienceDef).toBeGreaterThan(bare.stats.scienceDef);
  });

  it('壊れたセーブ由来のスロット違い装備は能力へ反映しない', async () => {
    const c = await content();
    const spec = {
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
      skills: [],
      equipment: {},
    };
    const bare = makeHero(spec, c.items, c.sets);
    const mismatched = makeHero({ ...spec, equipment: { weapon: 'aomori-ringo-no-yoroi' } }, c.items, c.sets);

    expect(mismatched.stats).toEqual(bare.stats);
    expect(mismatched.elementResists).toEqual([]);
  });

  it('属性武器は主人公の通常攻撃に属性を付与する', async () => {
    const c = await content();
    const hero = makeHero(
      {
        name: 'ハル',
        level: 1,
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
        growth: { hp: 0, mp: 0, atk: 0, def: 0, spd: 0, wis: 0 },
        skills: [],
        equipment: { weapon: 'aomori-maguro-zutsuki' },
      },
      c.items,
      c.sets,
    );
    expect(hero.element).toBe('mizu');
  });

  it('属性防具は同じ属性のダメージを軽減する', async () => {
    const c = await content();
    const { state } = await setup();
    const armor = c.items.get('aomori-nebuta-no-kabuto')!;
    const defended = {
      ...state.ally.hero,
      elementResists: [armor.element!],
    };
    const attacker = { ...state.enemy, element: armor.element! };
    const baseInput = {
      attacker,
      skill: null,
      score: null,
      combo: 0,
      canCrit: false,
      settings: c.settings,
      elements: c.elements,
    };
    const normal = computeDamage({ ...baseInput, defender: state.ally.hero, rng: createRng('normal') });
    const resisted = computeDamage({ ...baseInput, defender: defended, rng: createRng('resisted') });
    expect(resisted.amount).toBeLessThan(normal.amount);
  });

  it('5点そろうとセットボーナス（属性倍率）がつく', async () => {
    const c = await content();
    const set = c.sets.get('set-aomori')!;
    const equipment = {
      weapon: set.pieces[0]!,
      head: set.pieces[1]!,
      chest: set.pieces[2]!,
      legs: set.pieces[3]!,
      feet: set.pieces[4]!,
    };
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
        skills: [],
        equipment,
      },
      c.items,
      c.sets,
    );
    expect(hero.elementBoost?.mizu).toBeGreaterThan(1);
  });
});

describe('敗北', () => {
  it('主人公と仲間が全滅したら defeat', async () => {
    const { state } = await setup({ level: 1, enemyId: 'aomori-boss-tsugaru-no-nushi', enemyLevel: 20 });
    const s: BattleState = { ...state, ally: { ...state.ally, hero: { ...state.ally.hero, hp: 1 } } };
    const r = turns(s, 10);
    expect(r.outcome).toBe('defeat');
    expect(r.log.filter((e) => e.t === 'ko' && e.targetId === 'hero')).toHaveLength(1);
  });

  it('たおれた 主人公は コマンドを 出せないが、wait なら オトモが たたかう', async () => {
    const { state } = await setup({ withMonster: true, enemyLevel: 10 });
    const down: BattleState = {
      ...state,
      ally: { ...state.ally, hero: { ...state.ally.hero, hp: 0 } },
      enemy: toughen(state.enemy),
    };
    expect(isHeroReady(down)).toBe(false);
    expect(act(down, { kind: 'attack' }, D).events).toEqual([]);
    const r = act(down, { kind: 'wait' }, D);
    expect(r.events.some((e) => e.t === 'act' && e.actorId === 'pal' && e.auto)).toBe(true);
    expect(r.state.turn).toBe(2);
  });
});

describe('技の命中と追加効果', () => {
  it('外れた技はダメージを与えず、回答によるゲージをためる', async () => {
    const skill = testSkill({ accuracy: 0 });
    const def = withSkills([skill]);
    const { state } = await setup({ skills: [skill.id], def });
    const result = act(tough(state), { kind: 'skill', skillId: skill.id, result: R(1) }, def);
    expect(result.events.some((event) => event.t === 'miss' && event.side === 'enemy')).toBe(true);
    expect(result.events.some((event) => event.t === 'damage' && event.side === 'enemy')).toBe(false);
    expect(result.state.player.subjectGauges.kokugo).toBeGreaterThan(0);
  });

  it('命中した攻撃の追加効果は対象の能力を変える', async () => {
    const skill = testSkill({
      accuracy: 100,
      additionalEffect: { stat: 'def', target: 'target', multiplier: 0.8, chance: 100, turns: 3 },
    });
    const def = withSkills([skill]);
    const { state } = await setup({ skills: [skill.id], def });
    const result = act(tough(state), { kind: 'skill', skillId: skill.id, result: R(1) }, def);
    expect(result.state.enemy.buffs.def?.mult).toBe(0.8);
    expect(result.events.some((event) => event.t === 'buff' && event.targetId === state.enemy.id)).toBe(true);
  });
  it('敵と仲間の攻撃技にも命中判定を適用する', async () => {
    const skill = testSkill({ accuracy: 0 });
    const { state } = await setup({ withMonster: true });
    const battle = tough(state);
    const companion = battle.ally.monsters[0]!;
    const events: BattleEvent[] = [];
    const action = { actionId: 'turn:1:action:1' } as const;
    resolveHit(battle, D, createRng('enemy-miss'), events, action, {
      attacker: battle.enemy,
      defender: companion,
      side: 'ally',
      skill,
      score: null,
    });
    resolveHit(battle, D, createRng('companion-miss'), events, action, {
      attacker: companion,
      defender: battle.enemy,
      side: 'enemy',
      skill,
      score: null,
    });
    expect(events.filter((event) => event.t === 'miss')).toHaveLength(2);
    expect(events.some((event) => event.t === 'damage')).toBe(false);
  });

  it('相手を倒した攻撃の自分向け追加効果は使用者にかかる', async () => {
    const { state, c } = await setup({ withMonster: true });
    const battle = tough(state);
    const front = battle.ally.monsters[0]!;
    front.hp = 1;
    const skill = D.skills.get('sk-happa-arashi')!;
    const reserve = makeMonster(c.monsters.get('aomori-ringoron')!, 3, 'pal2');
    battle.ally.monsters.push(reserve);
    const events: BattleEvent[] = [];

    resolveHit(
      battle,
      D,
      createRng('self-effect-on-ko'),
      events,
      { actionId: 'turn:1:action:1' },
      {
        attacker: battle.enemy,
        defender: front,
        side: 'ally',
        skill: { ...skill, additionalEffect: { ...skill.additionalEffect!, chance: 100 } },
        score: null,
      },
    );

    expect(front.hp).toBe(0);
    expect(battle.companion?.id).toBe(reserve.id);
    expect(battle.enemy.buffs.atk?.mult).toBe(1.2);
    expect(events).toContainEqual(
      expect.objectContaining({ t: 'buff', side: 'enemy', targetId: battle.enemy.id, stat: 'atk' }),
    );
  });

  it('追加効果は発動確率0%なら発生せず、対象が倒れた後も発生しない', async () => {
    const skill = testSkill({
      accuracy: 100,
      additionalEffect: { stat: 'def', target: 'target', multiplier: 0.8, chance: 0, turns: 3 },
    });
    const def = withSkills([skill]);
    const { state } = await setup({ skills: [skill.id], def });
    const result = act(tough(state), { kind: 'skill', skillId: skill.id, result: R(1) }, def);
    expect(result.state.enemy.buffs.def).toBeUndefined();
    const lethal = { ...skill, additionalEffect: { ...skill.additionalEffect!, chance: 100 } };
    const fragile = { ...state, enemy: { ...state.enemy, hp: 1 } };
    const finished = act(fragile, { kind: 'skill', skillId: skill.id, result: R(1) }, withSkills([lethal]));
    expect(finished.events.some((event) => event.t === 'buff' && event.side === 'enemy')).toBe(false);
  });
});

it.each([
  [0.4, 'attack'],
  [0.95, 'defend'],
] as const)('敵が高HPで %s を引いて %s するとき技定義を取得しない', async (roll, command) => {
  const { state } = await setup();
  state.enemy.skills = ['sk-tashizan-giri'];
  const def = { ...D, skills: new Map(D.skills) };
  const skillGet = vi.spyOn(def.skills, 'get');
  const rng = createRng('enemy-intent');
  vi.spyOn(rng, 'next').mockReturnValueOnce(roll);
  const events: BattleEvent[] = [];
  resolveEnemyTurn(state, def, rng, events, { actionId: 'turn:1:action:0' });
  expect(events[0]).toMatchObject({ t: 'act', side: 'enemy', command });
  expect(skillGet).not.toHaveBeenCalled();
});

it('ネブタイショウは前衛を攻撃し、予告の次のターンだけ主人公を狙う', async () => {
  const { state } = await setup({ enemyId: 'aomori-midboss-nebuta-taisho', withMonster: true });
  const battle = { ...tough(state), isBossBattle: true, turn: 2 };
  const def = withSkills([]);
  const skillGet = vi.spyOn(def.skills, 'get');
  const enemySkillLookups = () => skillGet.mock.calls.filter(([id]) => battle.enemy.skills.includes(id));
  const before = act(battle, { kind: 'attack' }, def);
  expect(enemySkillLookups().length).toBeGreaterThan(0);
  expect(before.events.at(-1)?.t).toBe('bossTargetWarning');
  expect(
    before.events.some(
      (event) => event.t === 'act' && event.side === 'enemy' && event.targetIds.includes('hero'),
    ),
  ).toBe(false);
  skillGet.mockClear();
  const after = act(before.state, { kind: 'attack' }, def);
  expect(enemySkillLookups()).toHaveLength(0);
  expect(after.events).toContainEqual(
    expect.objectContaining({ t: 'damage', side: 'ally', targetId: 'hero' }),
  );
  expect(after.events.some((event) => event.t === 'bossTargetWarning')).toBe(false);
});

it('予告されたターンは傷ついた主人公を先に回復し、その後に狙い撃ちを受ける', async () => {
  const { state } = await setup({ enemyId: 'aomori-midboss-nebuta-taisho', withMonster: true });
  const battle = { ...tough(state), isBossBattle: true, turn: 3 };
  battle.ally.hero.hp -= 25;
  battle.ally.monsters[0]!.hp -= 80;
  const step = act(battle, { kind: 'item', itemId: 'aomori-ringo' }, D);
  expect(step.evaluation.allowed).toBe(true);
  const heal = step.events.findIndex((e) => e.t === 'heal' && e.targetId === 'hero' && e.amount === 15);
  const damage = step.events.findIndex((e) => e.t === 'damage' && e.targetId === 'hero');
  expect(heal).toBeGreaterThanOrEqual(0);
  expect(damage).toBeGreaterThan(heal);
});

it('ボスの先制攻撃で倒れた主人公は通常攻撃せず、オトモは行動する', async () => {
  const { state } = await setup({ enemyId: 'aomori-midboss-nebuta-taisho', withMonster: true });
  const battle = { ...tough(state), isBossBattle: true, turn: 3 };
  battle.ally.hero.hp = 1;
  battle.ally.hero.stats.spd = 1;
  battle.ally.monsters[0]!.stats.spd = 0;
  battle.enemy.stats.spd = 999;

  const result = act(battle, { kind: 'attack' }, D);
  expect(result.evaluation.allowed).toBe(true);
  expect(result.state.ally.hero.hp).toBe(0);
  expect(result.events.flatMap((event) => (event.t === 'act' ? [event.actorId] : []))).toEqual([
    battle.enemy.id,
    battle.ally.monsters[0]!.id,
  ]);
  expect(result.state.outcome).toBe('ongoing');
  expect(result.state.turn).toBe(4);
});

it.each([
  ['aomori-boss-tsugaru-no-nushi', 4],
  ['aomori-lastboss-tsugaru-tamenobu', 5],
] as const)('%s はターン%dの前に主人公への攻撃を予告する', async (enemyId, turn) => {
  const { state } = await setup({ enemyId, withMonster: true });
  const battle = { ...tough(state), isBossBattle: true, turn: turn - 1 };
  const before = act(battle, { kind: 'attack' }, D);
  expect(before.events.at(-1)?.t).toBe('bossTargetWarning');
  expect(act(before.state, { kind: 'attack' }, D).events).toContainEqual(
    expect.objectContaining({ t: 'damage', side: 'ally', targetId: 'hero' }),
  );
});

it('カタカナしばりは最初の1回だけゲージとMPを使い、3回で解除する', async () => {
  const skill = D.skills.get('sk-katakana-shibari')!;
  const { state } = await setup({ skills: [skill.id] });
  let current = tough(state);
  current.player.subjectGauges.kokugo = skill.costGauge;
  current.ally.hero.skillMp = { [skill.id]: 1 };
  const command = { kind: 'skill', skillId: skill.id, result: R(1) } as const;
  for (const remain of [2, 1, 0]) {
    const result = act(current, command, D);
    expect(result.events).toContainEqual(expect.objectContaining({ t: 'skillLock', remain }));
    expect(result.events.some(({ t }) => t === 'gaugeUse')).toBe(remain === 2);
    expect(result.state.ally.hero.skillMp?.[skill.id]).toBe(0);
    current = result.state;
    if (remain > 0) {
      expect(current.player.skillLock).toEqual({ skillId: skill.id, turns: remain });
      expect(act(current, { kind: 'attack' }, D).state.turn).toBe(current.turn);
    }
  }
  expect(current.player.skillLock).toBeUndefined();
  expect(act(current, { kind: 'attack' }, D).state.turn).toBeGreaterThan(current.turn);
});
