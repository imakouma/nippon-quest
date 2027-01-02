import { readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import { Box3 } from 'three';
import world from '../../content/world/japan.json';
import { areas, isRegion } from '../../experiments/aomori-3d/regions';
import { createNewGame } from '../../src/core/state/newGame';
import { storyShot } from '../../src/rendering/storyShots';
import { storyActors } from '../../src/rendering/storyActors';
import { buildStorySet } from '../../src/rendering/storySet';
import { mapArrivalStory } from '../../src/scenes/overworld/storyFlow';
import {
  midBossStoryLines,
  areaBossStoryLines,
  lastBossStoryLines,
  islandBossIntroLines,
  islandEpilogueLines,
} from '../../src/scenes/overworld/chapterMilestones';
import { setDictionary, t } from '../../src/ui/i18n';
import type { DialogueLine } from '../../src/ui/dialogue';

beforeAll(() => setDictionary(JSON.parse(readFileSync('content/i18n/ja.json', 'utf8'))));
const game = createNewGame({ name: 'コウ', grade: 3 }, 100);
function resolve(lines: DialogueLine[]) {
  const token = lines[0]?.shot;
  if (!token) throw Error('物語の舞台がありません');
  expect(lines.every((l) => l.shot === token)).toBe(true);
  return storyShot(token);
}
it('全国47町・地方9章の到着は実際の名所を使い、シオリの101行では本人がいる', () => {
  const landmarks = new Set<string>();
  let shiori = 0,
    count = 0;
  for (const island of world.islands) {
    const state = structuredClone(game);
    state.progress.islandsCleared = world.islands
      .filter((other) => other.order < island.order)
      .map((other) => other.id);
    const keys = island.areas.map((id) => id + '-town');
    if (island.order > 1) keys.push(island.areas[0] + '-field');
    for (const key of keys) {
      const id = key.split('-')[0]!;
      if (!isRegion(id)) throw Error(id);
      const lines = mapArrivalStory(key, state)!.lines;
      const shot = resolve(lines);
      expect(shot.journey?.area).toBe(id);
      const landmark = shot.journey!.landmark;
      expect(areas[id].area.motifs.some((m) => m.id === landmark)).toBe(true);
      landmarks.add(landmark);
      const stage = buildStorySet(shot);
      stage.animate(0.75);
      const scene = stage.root.getObjectByName(landmark);
      expect(scene, landmark).toBeDefined();
      expect(new Box3().setFromObject(scene!).isEmpty()).toBe(false);
      stage.dispose();
      const spoken = lines.filter((l) => l.speaker === t('field.storyHaru')).length;
      if (spoken) {
        expect(shot.resident).toBe('story-shiori');
        expect(shot.prop).toBe('book');
        shiori += spoken;
      }
      count++;
    }
  }
  expect([count, shiori, landmarks.size]).toEqual([56, 101, 47]);
});
it('各県の3つの節目と地方ボスの前後で、161場面すべてに該当の相手がいる', () => {
  const shots = new Set<string>();
  for (const island of world.islands) {
    for (const id of island.areas) {
      if (!isRegion(id)) throw Error(id);
      const { area } = areas[id];
      for (const [lines, opponent] of [
        [midBossStoryLines(id, game), area.midBoss],
        [areaBossStoryLines(id, game), area.boss],
        [lastBossStoryLines(id, game.player.name), area.secret.boss],
      ] as const) {
        const shot = resolve(lines);
        expect(shot.guest).toBe(opponent);
        shots.add(lines[0]!.shot!);
      }
    }
    for (const lines of [
      islandBossIntroLines(island.id, 'ボス', game.player.name),
      islandEpilogueLines(island.id, {
        playerName: game.player.name,
        bossName: 'ボス',
        companion: { id: 'iwate-kodamaru', name: 'コダマル' },
      }),
    ]) {
      const shot = resolve(lines);
      expect(shot.guest).toBe(island.bossId);
      const actors = storyActors(shot);
      actors.animate(0.35, false);
      expect(actors.root.getObjectByName(island.bossId)).toBeDefined();
      if (lines.length > 4) expect(actors.root.getObjectByName('iwate-kodamaru')).toBeDefined();
      actors.dispose();
      shots.add(lines[0]!.shot!);
    }
  }
  expect(shots.size).toBe(161);
});
