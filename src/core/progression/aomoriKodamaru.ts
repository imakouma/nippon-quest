import type { GameState } from '../state/schema';
import { AOMORI_FIRST_WILD_COUNTER } from './battleTutorial';
import { regionBossDefeated, regionBossFlag } from './route';
import { hasStoryCompanion } from './storyCompanion';

export const KODAMARU_ID = 'iwate-kodamaru';
export const SANNAI_RESCUE_ENEMY = 'aomori-ringoron';
const counter = 'story.aomori.kodamaru';

export function aomoriKodamaruPhase(game: GameState): 'inactive' | 'rescue' | 'following' {
  if (game.progress.counters[AOMORI_FIRST_WILD_COUNTER] !== 2 || hasStoryCompanion(game)) return 'inactive';
  const phase = game.progress.counters[counter];
  if (phase === 1) return 'following';
  return phase !== 2 &&
    game.progress.eventsDone.includes(regionBossFlag('aomori', 'nebuta')) &&
    !regionBossDefeated(game.progress, 'aomori', 'sannai')
    ? 'rescue'
    : 'inactive';
}

export function setAomoriKodamaruPhase(game: GameState, phase: 'following' | 'departed'): GameState {
  return {
    ...game,
    updatedAt: Date.now(),
    progress: {
      ...game.progress,
      counters: { ...game.progress.counters, [counter]: phase === 'following' ? 1 : 2 },
    },
  };
}
