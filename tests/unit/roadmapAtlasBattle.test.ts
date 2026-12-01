import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import ja from '../../content/i18n/ja.json';
import {
  progressionPrefix,
  subjectBurstForGrade,
  trainedAssignedSkill,
} from '../../src/core/progression/assignedSkillTraining';
import { assignedSkillIds, subjectSkillRows } from '../../src/core/progression/subjectSkillAssignments';
import { stripRuby } from '../../src/ui/ruby';
import { content } from './helpers';

interface AtlasMove {
  id: string;
  battle: { effect: string; power: number[]; accuracy: number[]; costGauge: number };
}
const bundle = readFileSync('public/learning-atlas/atlas-subject-data.js', 'utf8');
const { atlasSubjects: atlas, atlasAbilityLabels } = runInNewContext(bundle + '\nwindow', {
  window: {},
}) as { atlasSubjects: Record<string, { skills: AtlasMove[] }>; atlasAbilityLabels: Record<string, string> };

test('本編と確認用マップで戦闘能力の表示名が一致する', () => {
  for (const [key, template] of Object.entries(ja.roadmapAbility)) {
    expect(atlasAbilityLabels[key]).toBe(stripRuby(template));
  }
});

test('ロードマップの全技は戦闘と同じ消費・レベル別の威力・命中を表示する', async () => {
  const game = await content();
  for (const [subject] of subjectSkillRows) {
    const moves = atlas[subject]!.skills;
    expect(new Set(moves.map((move) => move.id))).toEqual(assignedSkillIds(subject));
    for (const { id, battle } of moves) {
      const skill = game.skills.get(id)!;
      expect(battle, id).toBeDefined();
      expect(battle.costGauge).toBe(skill.costGauge);
      const profiles = [1, 2, 3, 4].map((level) =>
        subjectBurstForGrade(
          trainedAssignedSkill(skill, { [progressionPrefix(subject) + '-level:' + id]: level }),
          1,
          game.settings.subjectGauge.uniqueSkills,
        ),
      );
      expect(battle.power).toEqual(profiles.map((p) => p.power));
      expect(battle.accuracy).toEqual(profiles.map((p) => p.accuracy ?? 100));
    }
  }
});

test('相性と追加効果は命中後に起きる実際の効果を伝える', () => {
  const effectOf = (subject: string, id: string) =>
    atlas[subject]!.skills.find((s) => s.id === id)!.battle.effect;
  expect(effectOf('sansu', 'sk-tashizan-giri')).toMatch(/ミズ.*ヒノ.*2倍/);
  expect(effectOf('seikatsu', 'sk-happa-arashi')).toMatch(/30%.*こうげき.*3ターン.*1.2倍/);
  expect(effectOf('rika', 'sk-rika-g5-typhoon')).toMatch(/30%.*ぼうぎょ.*3ターン.*1.2倍/);
});
