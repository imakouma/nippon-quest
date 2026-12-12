import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import ja from '../../content/i18n/ja.json';
import moveMpLimits from '../../content/skill-mp-limits.json';
import { reachableSkillStages } from '../../scripts/roadmap-atlas-levels';
import { evaluateBattleCommand } from '../../src/core/battle/commandEvaluation';
import { createBattle } from '../../src/core/battle/engine';
import { makeMonster } from '../../src/core/battle/factory';
import { partyFromGameState } from '../../src/core/battle/setup';
import {
  progressionPrefix,
  subjectBurstForGrade,
  trainedAssignedSkill,
} from '../../src/core/progression/assignedSkillTraining';
import { assignedSkillIds } from '../../src/core/progression/subjectSkillAssignments';
import { subjectSkillRows } from '../../src/core/progression/subjectSkillRows';
import { createNewGame } from '../../src/core/state/newGame';
import { stripRuby } from '../../src/ui/ruby';
import { content } from './helpers';

interface AtlasMove {
  id: string;
  name: string;
  grade: number;
  gradeEnd?: number;
  requires: string[];
  levels: string[][];
  battle: {
    element: string;
    extraEffect?: string;
    power: number[];
    accuracy: number[];
    costGauge: number;
    maxMp: number;
  };
}
const bundle = readFileSync('public/learning-atlas/atlas-subject-data.js', 'utf8');
const {
  atlasSubjects: atlas,
  atlasAbilityLabels,
  atlasElements,
} = runInNewContext(bundle + '\nwindow', {
  window: {},
}) as {
  atlasSubjects: Record<string, { skills: AtlasMove[] }>;
  atlasAbilityLabels: Record<string, string>;
  atlasElements: Record<string, { name: string; icon: string }>;
};

test('本編と確認用マップで戦闘能力の表示名が一致する', () => {
  for (const [key, template] of Object.entries(ja.roadmapAbility)) {
    expect(atlasAbilityLabels[key]).toBe(stripRuby(template));
  }
  expect(atlasAbilityLabels.mp).toBe('MP');
});

test('習得専用の技と末尾の空欄を扱い、途中の抜けを生成時に検知する', () => {
  expect(reachableSkillStages('fixed', [])).toEqual([]);
  expect(reachableSkillStages('fixed', [[], []])).toEqual([]);
  expect(reachableSkillStages('growing', [['unit-a'], []])).toEqual([['unit-a']]);
  expect(() => reachableSkillStages('gap', [['unit-a'], [], ['unit-c']])).toThrow('gap');
});

test('3・4年のかけざんハンマーは一度だけ習得し、小数のかけ算まで同じ技を育てる', async () => {
  const canonical = 'sk-math-3-03';
  const game = await content();
  expect(game.skills.has('sk-math-4-multiply')).toBe(false);
  expect(game.skills.get(canonical)?.gradeRange).toEqual([3, 4]);
  const hammers = atlas.sansu!.skills.filter((s) => s.name === 'かけざんハンマー');
  expect(hammers).toHaveLength(1);
  expect(hammers[0]).toMatchObject({
    id: canonical,
    grade: 3,
    gradeEnd: 4,
    requires: ['sansu.g3.legacy-math-3-1'],
    levels: [
      ['sansu.g3.legacy-math-3-11'],
      ['sansu.g3.legacy-math-3-17'],
      ['sansu.g4.legacy-math-4-8'],
      ['sansu.g4.legacy-math-4-12'],
      ['sansu.g5.legacy-math-5-4'],
    ],
    battle: { power: [120, 140, 160, 180, 200, 220], accuracy: [88, 92, 96, 100, 100, 100] },
  });
});

test('ロードマップの全技は戦闘と同じ消費・レベル別の威力・命中を表示する', async () => {
  const game = await content();
  for (const [subject] of subjectSkillRows) {
    const moves = atlas[subject]!.skills;
    expect(new Set(moves.map((move) => move.id))).toEqual(assignedSkillIds(subject));
    for (const { id, levels, battle } of moves) {
      const skill = game.skills.get(id)!;
      expect(battle, id).toBeDefined();
      expect(battle.costGauge).toBe(skill.costGauge);
      expect(battle.maxMp, id).toBeGreaterThan(0);
      expect(battle.maxMp, id).toBe(moveMpLimits[id as keyof typeof moveMpLimits]);
      expect(battle.element).toBe(skill.element);
      const profiles = Array.from({ length: 1 + levels.length }, (_, index) =>
        subjectBurstForGrade(
          trainedAssignedSkill(skill, { [progressionPrefix(subject) + '-level:' + id]: index + 1 }),
          1,
          game.settings.subjectGauge.uniqueSkills,
        ),
      );
      expect(profiles.every((profile) => profile.costGauge === battle.costGauge)).toBe(true);
      expect(battle.power).toEqual(profiles.map((p) => p.power));
      expect(battle.accuracy).toEqual(profiles.map((p) => p.accuracy ?? 100));
      expect(battle.power.at(-1)).toBe(skill.power);
    }
  }
});

test('技の発動に必要な教科ゲージがロードマップの設定と一致する', async () => {
  const game = await content();
  const save = createNewGame({ name: 'ハル', grade: 3 });
  save.player.mp = 0;
  const state = createBattle(
    {
      ally: partyFromGameState(save, game),
      enemy: makeMonster(game.monsters.get('aomori-ringoron')!, 1),
      seed: 'roadmap-cost',
    },
    game,
  );
  for (const [subject] of subjectSkillRows) {
    for (const { id, battle } of atlas[subject]!.skills) {
      state.ally.hero.skills = [id];
      const ref = { kind: 'skill', skillId: id } as const;
      if (battle.costGauge > 0) {
        state.player.subjectGauges[subject] = battle.costGauge - 1;
        expect(evaluateBattleCommand(state, ref, game).reason, id).toBe('insufficient-gauge');
      }
      state.player.subjectGauges[subject] = battle.costGauge;
      expect(evaluateBattleCommand(state, ref, game), id).toMatchObject({
        allowed: true,
        costs: battle.costGauge ? [{ kind: 'gauge', subject, amount: battle.costGauge }] : [],
      });
    }
  }
});

test('各属性のマークは本編の属性に対応する', async () => {
  const game = await content();
  for (const id of game.elements.elements) {
    const entry = atlasElements[id]!;
    expect(entry.name).toBe(ja.elements[id]);
    expect(entry.icon).toMatch(/^data:image\//);
  }
});

test('追加効果を持つ攻撃技だけに効果の説明を表示する', () => {
  const effectOf = (subject: string, id: string) =>
    atlas[subject]!.skills.find((s) => s.id === id)!.battle.extraEffect;
  expect(effectOf('sansu', 'sk-tashizan-giri')).toBeUndefined();
  expect(effectOf('seikatsu', 'sk-happa-arashi')).toMatch(/30%.*こうげき.*3ターン.*1.2倍/);
  expect(effectOf('rika', 'sk-rika-g5-typhoon')).toMatch(/30%.*ぼうぎょ.*3ターン.*1.2倍/);
});
