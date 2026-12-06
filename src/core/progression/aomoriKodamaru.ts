import { applyReward } from './eventReward';
import type { GameState } from '../state/schema';
import { AOMORI_FIRST_WILD_COUNTER } from './battleTutorial';
import { regionBossDefeated, regionBossFlag } from './route';
import { hasStoryCompanion } from './storyCompanion';
import { KAGURABI_ID } from './aomoriKagurabi';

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

export const IZUMIKO_ID = 'iwate-izumiko';
export const TSUGARU_RESCUE_ENEMY = 'aomori-magurodo';
const izumikoCounter = 'story.aomori.izumiko';

export function aomoriIzumikoPhase(game: GameState): 'inactive' | 'rescue' | 'following' {
  if (game.progress.counters[AOMORI_FIRST_WILD_COUNTER] !== 2 || hasStoryCompanion(game)) return 'inactive';
  if (game.progress.counters[izumikoCounter] === 1) return 'following';
  return (game.progress.counters[counter] ?? 0) > 0 && !regionBossDefeated(game.progress, 'aomori', 'tsugaru')
    ? 'rescue'
    : 'inactive';
}

export function completeAomoriIzumiko(game: GameState): GameState {
  return {
    ...game,
    updatedAt: Date.now(),
    progress: {
      ...game.progress,
      counters: { ...game.progress.counters, [izumikoCounter]: 1 },
    },
  };
}

export function aomoriPlazaPending(game: GameState): boolean {
  return game.progress.counters[izumikoCounter] === 1 && game.progress.counters['story.aomori.riku'] !== 2;
}

export function aomoriRival(game: GameState): string | undefined {
  const partner = game.party.owned.find(({ monsterId }) =>
    [KAGURABI_ID, KODAMARU_ID, IZUMIKO_ID].includes(monsterId),
  )?.monsterId;
  return partner === KAGURABI_ID
    ? IZUMIKO_ID
    : partner === KODAMARU_ID
      ? KAGURABI_ID
      : partner === IZUMIKO_ID
        ? KODAMARU_ID
        : undefined;
}

export function setAomoriRikuResult(game: GameState, won: boolean): GameState {
  return {
    ...game,
    updatedAt: Date.now(),
    progress: {
      ...game.progress,
      counters: { ...game.progress.counters, 'story.aomori.riku': won ? 2 : 1 },
    },
  };
}

export function prepareAomoriRikuRetry(game: GameState): GameState {
  const retry = setAomoriRikuResult(game, false);
  if (game.progress.counters['story.aomori.riku']) return retry;
  return applyReward(retry, { items: [{ itemId: 'common-musubi-dama', n: 1 }] }, retry.updatedAt).state;
}

export const AOMORI_MUSUBI_LESSON = 'story.aomori.musubi';
export const AOMORI_MUSUBI_WILD = ['aomori-nebutan', 'aomori-ringoron', 'aomori-magurodo'] as const;

export function aomoriMusubiPending(game: GameState): boolean {
  return (
    game.progress.counters['story.aomori.riku'] === 1 &&
    !game.progress.eventsDone.includes(AOMORI_MUSUBI_LESSON)
  );
}
