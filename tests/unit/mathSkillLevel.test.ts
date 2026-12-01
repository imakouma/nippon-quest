import { describe, expect, it } from 'vitest';
import definitions from '../../content/skills.json';
import levelUnits from '../../content/math-skill-level-units.json';
import unlockUnits from '../../content/math-skill-prerequisites.json';
import questionUnits from '../../content/math-roadmap-questions.json';
import { skillSchema } from '../../src/core/content/schemas';
import { trainedAssignedSkill } from '../../src/core/progression/assignedSkillTraining';
import {
  mathRoadmapProgress,
  recordMathPerfect,
  syncMathRoadmap,
} from '../../src/core/progression/mathRoadmap';
import { migrate } from '../../src/core/state/migrations';
import { createNewGame } from '../../src/core/state/newGame';

const addition = 'sk-tashizan-giri';
const questions: Record<string, string[]> = questionUnits;
const fresh = () => createNewGame({ name: 'ハル', grade: 1 }, 100);
function mark(game: ReturnType<typeof fresh>, ids: string[]) {
  for (const q of ids) game.progress.counters['addition-perfect:' + q] = 1;
}
const row = (game: ReturnType<typeof fresh>, id: string) =>
  mathRoadmapProgress(game).find((s) => s.id === id)!;

describe('算数技の単元による成長', () => {
  it('算数の全技の各段階で、必要単元の最後の1問が満点になるまで昇級しない', () => {
    expect(Object.keys(levelUnits).sort()).toEqual(Object.keys(unlockUnits).sort());
    for (const [id, stages] of Object.entries(levelUnits)) {
      const game = fresh();
      mark(
        game,
        unlockUnits[id as keyof typeof unlockUnits].flatMap((u) => questions[u]!),
      );
      syncMathRoadmap(game);
      let expectedLevel = 1;
      for (const units of stages) {
        if (!units.length) break;
        const ids = units.flatMap((unit) => questions[unit]!);
        const last = ids.pop()!;
        mark(game, ids);
        const before = row(game, id);
        expect(before.level, id).toBe(expectedLevel);
        expect(
          before.levelNeeds.reduce((sum, n) => sum + n.left, 0),
          id,
        ).toBe(1);
        expectedLevel++;
        expect(recordMathPerfect(game, last)).toContainEqual({ id, level: expectedLevel, learned: false });
        expect(recordMathPerfect(game, last)).toEqual([]);
      }
      expect(row(game, id)).toMatchObject({ level: expectedLevel, nextLevel: null });
    }
  });
  it('後の段階を先に終えても、前の段階が残る間は次のレベルに進まない', () => {
    const game = fresh();
    mark(
      game,
      unlockUnits[addition].flatMap((u) => questions[u]!),
    );
    const [first, second] = levelUnits[addition];
    mark(
      game,
      second!.flatMap((unit) => questions[unit]!),
    );
    syncMathRoadmap(game);
    expect(row(game, addition).level).toBe(1);
    mark(
      game,
      first!.flatMap((unit) => questions[unit]!),
    );
    expect(syncMathRoadmap(game)).toContainEqual({ id: addition, level: 3, learned: false });
  });
  it('旧セーブの習得済みレベルは引き継ぎ、新しい段階には単元の満点を求める', () => {
    const old = fresh();
    delete old.progress.counters['math-unit-levels'];
    old.player.skills.push(addition);
    old.progress.counters['math-training:' + addition] = 4;
    old.progress.counters['math-training:sk-math-1-08'] = 8;
    const game = migrate(old).state;
    expect(row(game, addition).level).toBe(3);
    expect(row(game, 'sk-math-1-08').level).toBe(1);
    expect(row(game, addition).levelNeeds.map((n) => n.unit)).toEqual(levelUnits[addition][2]);
    game.progress.counters['math-training:' + addition] = 8;
    expect(row(migrate(game).state, addition).level).toBe(3);
  });
  it('戦闘の威力と命中率は単元によるレベルを使う', () => {
    const game = fresh();
    const skill = skillSchema.parse(definitions.find((v) => v.id === addition));
    mark(
      game,
      unlockUnits[addition].flatMap((u) => questions[u]!),
    );
    syncMathRoadmap(game);
    const stages = [trainedAssignedSkill(skill, game.progress.counters)];
    for (const units of levelUnits[addition]) {
      mark(
        game,
        units.flatMap((u) => questions[u]!),
      );
      syncMathRoadmap(game);
      stages.push(trainedAssignedSkill(skill, game.progress.counters));
    }
    expect(stages.map((s) => s.power)).toEqual([31, 34, 37, 40]);
    expect(stages.map((s) => s.accuracy)).toEqual([88, 92, 96, 100]);
  });
});
