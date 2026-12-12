import type { GameState } from '../state/schema';
import { AOMORI_FIRST_WILD_COUNTER } from './battleTutorial';
import { regionBossDefeated } from './route';
import { hasStoryCompanion } from './storyCompanion';

export const KAGURABI_ID = 'iwate-kagurabi';
const counter = 'story.aomori.kagurabi';

export function aomoriKagurabiPhase(game: GameState): 'inactive' | 'rescue' | 'following' {
  if (game.progress.counters[AOMORI_FIRST_WILD_COUNTER] !== 2 || hasStoryCompanion(game)) return 'inactive';
  const phase = game.progress.counters[counter];
  if (phase === 1) return 'following';
  return phase === 2 || regionBossDefeated(game.progress, 'aomori', 'nebuta') ? 'inactive' : 'rescue';
}

export function setAomoriKagurabiPhase(
  game: GameState,
  phase: 'following' | 'departed',
  now = Date.now(),
): GameState {
  return {
    ...game,
    updatedAt: now,
    progress: {
      ...game.progress,
      counters: { ...game.progress.counters, [counter]: phase === 'following' ? 1 : 2 },
    },
  };
}
