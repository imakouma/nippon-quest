import { describe, expect, it, vi } from 'vitest';
import { createBattle } from '../../src/core/battle/engine';
import { makeMonster } from '../../src/core/battle/factory';
import { TUTORIAL_BATTLE_RULESET } from '../../src/core/battle/ruleset';
import { partyFromGameState } from '../../src/core/battle/setup';
import { createRng } from '../../src/core/rng';
import {
  beginBattleResume,
  checkpointBattleResume,
  discardBattleResume,
} from '../../src/core/state/battleResume';
import { createNewGame } from '../../src/core/state/newGame';
import { migrate } from '../../src/core/state/migrations';
import { gameStateSchema } from '../../src/core/state/schema';
import { content } from './helpers';

async function battleFixture() {
  const c = await content();
  const game = createNewGame({ name: 'ハル', grade: 3 }, 1_000);
  game.seed = 'resume-seed';
  const enemy = c.monsters.get('aomori-nebutan')!;
  const deps = {
    settings: c.settings,
    elements: c.elements,
    skills: c.skills,
    items: c.items,
    monsters: c.monsters,
  };
  const battle = createBattle(
    {
      ally: partyFromGameState(game, c),
      enemy: makeMonster(enemy, 2, 'enemy'),
      seed: 'battle-seed',
    },
    deps,
  );
  battle.log.push({ t: 'turnStart', turn: 1 });
  const questionRng = createRng('question-seed');
  questionRng.next();
  return { game, battle, questionRngState: questionRng.state() };
}

describe('battle resume snapshot', () => {
  it('カタカナしばりの残り回数を中断戦闘から復元する', async () => {
    const { game, battle, questionRngState } = await battleFixture();
    const skillLock = { skillId: 'sk-katakana-shibari', turns: 2 };
    battle.ally.hero.skills.push(skillLock.skillId);
    battle.player.skillLock = skillLock;
    const { state } = beginBattleResume(game, {
      launch: {
        enemyId: 'aomori-nebutan',
        level: 2,
        zone: 'field',
        encounterId: 'katakana-lock',
        encounterSource: { type: 'random' },
      },
      battleState: battle,
      questionSeed: 'question-seed',
      questionRngState,
      perfectBySubject: {},
    });
    expect(
      migrate(JSON.parse(JSON.stringify(state))).state.battle.active?.battleState.player.skillLock,
    ).toEqual(skillLock);
  });

  it('旧かけざんハンマーを選んだ直後の戦闘を、統合した技で再開する', async () => {
    const { game, battle, questionRngState } = await battleFixture();
    const oldId = 'sk-math-4-multiply',
      id = 'sk-math-3-03';
    battle.ally.hero.skills = [oldId, id];
    const { snapshot } = beginBattleResume(game, {
      launch: {
        enemyId: 'aomori-nebutan',
        level: 2,
        zone: 'field',
        encounterId: 'old-battle',
        encounterSource: { type: 'random' },
      },
      battleState: battle,
      questionSeed: 'question-seed',
      questionRngState,
      perfectBySubject: {},
    });
    snapshot.phase = {
      kind: 'resolved-command',
      command: { kind: 'skill', skillId: oldId, result: { score: 1, timeMs: 300, attempts: 1 } },
    };
    game.schemaVersion = 16;
    game.battle.active = snapshot;
    const active = migrate(game).state.battle.active!;
    expect(active.battleState.ally.hero.skills).toEqual([id]);
    expect(active.phase).toMatchObject({ kind: 'resolved-command', command: { skillId: id } });
  });
  it('統合した学習技を戦闘・同行者・チュートリアルの出題タグで引き継ぐ', async () => {
    const { game, battle, questionRngState } = await battleFixture();
    battle.ally.hero.skills = ['sk-math-3-08', 'sk-math-2-06'];
    battle.ally.monsters = [{ ...battle.enemy, id: 'companion', skills: ['sk-math-4-07'] }];
    battle.companion = { id: 'companion', name: '友', activeSkill: 'sk-math-4-07', passiveSkill: null };
    battle.enemy.skills = ['sk-math-4-abacus'];
    const old = beginBattleResume(game, {
      launch: {
        kind: 'tutorial',
        enemyId: 'aomori-nebutan',
        level: 2,
        zone: 'field',
        encounterId: 'math',
        encounterSource: { type: 'script' },
        party: battle.ally,
        scriptedQuestions: [
          {
            subject: 'sansu',
            gradeRange: [3, 4],
            tags: ['exercise', 'assigned:sk-math-3-08', 'assigned:sk-math-2-06'],
          },
        ],
      },
      battleState: battle,
      questionSeed: 'test',
      questionRngState,
      perfectBySubject: {},
    }).state;
    old.schemaVersion = 17;
    old.battle.active!.phase = {
      kind: 'resolved-command',
      command: { kind: 'skill', skillId: 'sk-math-3-08', result: { score: 1, timeMs: 300, attempts: 1 } },
    };
    const active = migrate(old).state.battle.active!;
    expect(active).toMatchObject({
      battleState: {
        ally: { hero: { skills: ['sk-math-2-06'] }, monsters: [{ skills: ['sk-math-3-12'] }] },
        companion: { activeSkill: 'sk-math-3-12' },
        enemy: { skills: ['sk-math-3-04'] },
      },
      launch: {
        party: { hero: { skills: ['sk-math-2-06'] } },
        scriptedQuestions: [{ tags: ['exercise', 'assigned:sk-math-2-06'] }],
      },
      phase: { kind: 'resolved-command', command: { skillId: 'sk-math-2-06' } },
    });
  });

  it.each([
    { gauge: 49, charge: ['sk-kuku-rush'], phase: 'awaiting-command', equipped: true },
    { gauge: 50, charge: ['sk-kuku-rush'], phase: 'resolved-command', equipped: true },
    { gauge: 50, charge: ['sk-kuku-rush', 'sk-burst-sansu'], phase: 'awaiting-command', equipped: false },
  ])(
    '通常技だったそろばんの中断戦闘でゲージ・空き枠を確認する $gauge / $charge',
    async ({ gauge, charge, phase, equipped }) => {
      const { game, battle, questionRngState } = await battleFixture();
      const id = 'sk-math-3-04';
      game.player.skills.push(id, ...charge);
      game.player.skillLoadout = { normal: [id], charge };
      battle.ally.hero.skills = [id, ...charge];
      battle.player.subjectGauges.sansu = gauge;
      const old = beginBattleResume(game, {
        launch: {
          enemyId: 'aomori-nebutan',
          level: 2,
          zone: 'field',
          encounterId: 'abacus',
          encounterSource: { type: 'random' },
        },
        battleState: battle,
        questionSeed: 'test',
        questionRngState,
        perfectBySubject: { sansu: 1 },
      }).state;
      old.schemaVersion = 17;
      old.battle.active!.phase = {
        kind: 'resolved-command',
        command: { kind: 'skill', skillId: id, result: { score: 1, timeMs: 300, attempts: 1 } },
      };
      const active = migrate(old).state.battle.active!;
      expect(active.phase.kind).toBe(phase);
      expect(active.battleState.ally.hero.skills.includes(id)).toBe(equipped);
      expect(active.battleState.player.subjectGauges.sansu).toBe(gauge);
      expect(active.battleState.turn).toBe(battle.turn);
      expect(active.perfectBySubject.sansu).toBe(1);
    },
  );
  it('永続sequenceを割り当て、表示履歴を除いたcommand境界を保存する', async () => {
    const { game, battle, questionRngState } = await battleFixture();

    const rng = { rolls: [17, 23] };
    battle.rngState = rng;
    const hp = battle.ally.hero.hp;
    const clone = vi.spyOn(globalThis, 'structuredClone');
    const started = (() => {
      try {
        const result = beginBattleResume(game, {
          launch: {
            enemyId: 'aomori-nebutan',
            level: 2,
            zone: 'field',
            encounterId: 'temporary-field-id',
            encounterSource: { type: 'random' },
          },
          battleState: battle,
          questionSeed: 'question-seed',
          questionRngState,
          perfectBySubject: {},
        });
        expect(clone.mock.calls.length).toBe(0);
        return result;
      } finally {
        clone.mockRestore();
      }
    })();
    battle.ally.hero.hp = 0;
    rng.rolls.push(42);

    expect(battle.log).toEqual([{ t: 'turnStart', turn: 1 }]);
    expect(started.snapshot.battleState.ally.hero.hp).toBe(hp);
    expect(started.snapshot.battleState.rngState).toEqual({ rolls: [17, 23] });
    expect(started.snapshot).toMatchObject({
      formatVersion: 1,
      battleId: 'resume-seed.battle.1',
      sequence: 1,
      phase: { kind: 'awaiting-command' },
    });
    expect(started.snapshot.launch.encounterId).toBe('temporary-field-id');
    expect(started.snapshot.battleState.log).toEqual([]);
    expect(started.state.battle.nextSequence).toBe(2);
    expect(started.state.battle.active).toEqual(started.snapshot);
    expect(game.battle).toEqual({ nextSequence: 1, finalizedThrough: 0, active: null });
    expect(gameStateSchema.safeParse(started.state).success).toBe(true);
  });

  it('resolved commandをact前stateとともに保存し、Tween後だけ次のstateへ進める', async () => {
    const { game, battle, questionRngState } = await battleFixture();
    const started = beginBattleResume(game, {
      launch: {
        enemyId: 'aomori-nebutan',
        level: 2,
        zone: 'field',
        encounterId: 'temporary-field-id',
        encounterSource: { type: 'random' },
      },
      battleState: battle,
      questionSeed: 'question-seed',
      questionRngState,
      perfectBySubject: {},
    });
    const resolved = checkpointBattleResume(started.state, started.snapshot.battleId, {
      battleState: battle,
      questionRngState,
      perfectBySubject: { sansu: 1 },
      phase: {
        kind: 'resolved-command',
        command: {
          kind: 'skill',
          skillId: 'sk-tashizan-giri',
          result: { score: 1, timeMs: 500, timeLimitMs: 2000, attempts: 1 },
        },
      },
    });

    expect(gameStateSchema.parse(structuredClone(resolved)).battle.active?.phase).toMatchObject({
      kind: 'resolved-command',
      command: { kind: 'skill', skillId: 'sk-tashizan-giri', result: { timeLimitMs: 2000 } },
    });
    expect(resolved.battle.active?.battleState).toEqual(started.snapshot.battleState);

    const afterTween = structuredClone(battle);
    afterTween.turn = 2;
    const safe = checkpointBattleResume(resolved, started.snapshot.battleId, {
      battleState: afterTween,
      questionRngState,
      perfectBySubject: { sansu: 1 },
      phase: { kind: 'awaiting-command' },
    });
    expect(safe.battle.active?.battleState.turn).toBe(2);
    expect(safe.battle.active?.phase).toEqual({ kind: 'awaiting-command' });
  });

  it('異なるbattleIdの遅延更新を無視し、安全な破棄でsequenceを確定する', async () => {
    const { game, battle, questionRngState } = await battleFixture();
    const started = beginBattleResume(game, {
      launch: {
        enemyId: 'aomori-nebutan',
        level: 2,
        zone: 'field',
        encounterId: 'temporary-field-id',
        encounterSource: { type: 'random' },
      },
      battleState: battle,
      questionSeed: 'question-seed',
      questionRngState,
      perfectBySubject: {},
    });

    expect(
      checkpointBattleResume(started.state, 'stale.battle.1', {
        battleState: { ...battle, turn: 99 },
        questionRngState,
        perfectBySubject: {},
        phase: { kind: 'awaiting-command' },
      }),
    ).toBe(started.state);

    const discarded = discardBattleResume(started.state, started.snapshot.battleId);
    expect(discarded.battle).toEqual({ nextSequence: 2, finalizedThrough: 1, active: null });
  });

  it('result境界で報酬eventと加入判断をround-tripする', async () => {
    const { game, battle, questionRngState } = await battleFixture();
    const started = beginBattleResume(game, {
      launch: {
        enemyId: 'aomori-nebutan',
        level: 2,
        zone: 'field',
        encounterId: 'temporary-field-id',
        encounterSource: { type: 'random' },
      },
      battleState: battle,
      questionSeed: 'question-seed',
      questionRngState,
      perfectBySubject: {},
    });
    const terminal = { ...battle, outcome: 'victory' as const };
    const result = checkpointBattleResume(started.state, started.snapshot.battleId, {
      battleState: terminal,
      questionRngState,
      perfectBySubject: { sansu: 2 },
      phase: {
        kind: 'awaiting-result',
        victory: {
          t: 'victory',
          actionId: 'turn:1:action:0',
          xp: 12,
          gold: 8,
          drops: ['item-apple'],
          recruitOffer: true,
          bonus: 1.2,
          maxCombo: 3,
        },
        recruitAccepted: true,
      },
    });

    const parsed = gameStateSchema.parse(structuredClone(result));
    expect(parsed.battle.active?.phase).toEqual(result.battle.active?.phase);
  });

  it('壊れたactive snapshotだけをnullへ救済する', async () => {
    const { game } = await battleFixture();
    const parsed = gameStateSchema.parse({
      ...game,
      battle: {
        nextSequence: 8,
        finalizedThrough: 6,
        active: { battleId: 'broken', battleState: { turn: Number.NaN } },
      },
    });

    expect(parsed.battle).toEqual({ nextSequence: 8, finalizedThrough: 6, active: null });
  });

  it('rulesetとscripted起動情報を保存後も維持する', async () => {
    const { game, battle, questionRngState } = await battleFixture();
    battle.ruleset = TUTORIAL_BATTLE_RULESET;
    const query = { subject: 'sansu' as const, gradeRange: [2, 3] as [2, 3] };
    const started = beginBattleResume(game, {
      launch: {
        enemyId: 'aomori-nebutan',
        level: 2,
        zone: 'field',
        encounterId: 'tutorial-id',
        encounterSource: { type: 'script' },
        kind: 'tutorial',
        party: battle.ally,
        scriptedQuestions: [query],
      },
      battleState: battle,
      questionSeed: 'question-seed',
      questionRngState,
      perfectBySubject: {},
    });

    const parsed = gameStateSchema.parse(structuredClone(started.state));
    expect(parsed.battle.active?.battleState.ruleset).toEqual(TUTORIAL_BATTLE_RULESET);
    expect(parsed.battle.active?.launch).toMatchObject({
      kind: 'tutorial',
      scriptedQuestions: [query],
    });
  });
});

it('技ごとのMPは中断戦闘と通常セーブで失われない', async () => {
  const { game, battle, questionRngState } = await battleFixture();
  game.player.skillMp = { 'sk-kazoe-giri': 3 };
  battle.ally.hero.skillMp = { 'sk-kazoe-giri': 2 };
  const { state } = beginBattleResume(game, {
    launch: {
      enemyId: 'aomori-nebutan',
      level: 2,
      zone: 'field',
      encounterId: 'skill-mp',
      encounterSource: { type: 'random' },
    },
    battleState: battle,
    questionSeed: 'question-seed',
    questionRngState,
    perfectBySubject: {},
  });
  const restored = gameStateSchema.parse(JSON.parse(JSON.stringify(state)));
  expect(restored.player.skillMp).toEqual({ 'sk-kazoe-giri': 3 });
  expect(restored.battle.active?.battleState.ally.hero.skillMp).toEqual({ 'sk-kazoe-giri': 2 });
});
