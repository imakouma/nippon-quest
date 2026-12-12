import { aomoriPaper, aomoriTownPaper, hasSeenAomoriTownPaper, recordAomoriTownPaper } from './aomoriPaper';
import type { AomoriStoryField } from './aomoriChapter';
import { t } from '../../ui/i18n';
import type Phaser from 'phaser';
import type { ContentIndex } from '../../core/content/loader';
import { preloadMonsterVisual } from '../battle/preloadMonsterImages';
import { storyCompanionId } from '../../core/progression/storyCompanion';
import { aomoriKagurabiPhase, setAomoriKagurabiPhase } from '../../core/progression/aomoriKagurabi';
import {
  aomoriIzumikoPhase,
  aomoriKodamaruPhase,
  setAomoriKodamaruPhase,
  IZUMIKO_ID,
  KODAMARU_ID,
  SANNAI_RESCUE_ENEMY,
  TSUGARU_RESCUE_ENEMY,
} from '../../core/progression/aomoriKodamaru';
import { KAGURABI_ID } from '../../core/progression/aomoriKagurabi';
import type { GameState } from '../../core/state/schema';

export const aomoriRescues = {
  nebuta: { phase: aomoriKagurabiPhase, guest: KAGURABI_ID, enemy: 'aomori-nebuta-musha', level: 2 },
  sannai: { phase: aomoriKodamaruPhase, guest: KAGURABI_ID, enemy: SANNAI_RESCUE_ENEMY, level: 3 },
  tsugaru: { phase: aomoriIzumikoPhase, guest: KODAMARU_ID, enemy: TSUGARU_RESCUE_ENEMY, level: 5 },
} as const;

export function aomoriRescueAt(game: GameState | undefined, area: string, region: string) {
  if (area !== 'aomori' || !game || !Object.hasOwn(aomoriRescues, region)) return undefined;
  const id = region as keyof typeof aomoriRescues;
  const rescue = aomoriRescues[id];
  return rescue.phase(game) === 'rescue' ? { ...rescue, id } : undefined;
}

export function aomoriFollowerId(game: GameState, map: string, region: string | null): string | undefined {
  if (map.startsWith('aomori-') && game.progress.counters['story.aomori.izumiko'] === 1) {
    const companion = storyCompanionId(game);
    if (companion) return companion;
  }
  if (map === 'aomori-field' && region === 'tsugaru' && aomoriIzumikoPhase(game) === 'following')
    return IZUMIKO_ID;
  if (map === 'aomori-field' && region === 'sannai' && aomoriKodamaruPhase(game) === 'following')
    return KODAMARU_ID;
  if (
    (map === 'aomori-town' || (map === 'aomori-field' && region === 'nebuta')) &&
    aomoriKagurabiPhase(game) === 'following'
  )
    return KAGURABI_ID;
  return undefined;
}

export const izumikoApproach = () =>
  aomoriPaper(22, [
    { speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.izumikoStones') },
    { speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.izumikoAskHelp') },
  ]);
export const izumikoAfter = () =>
  aomoriPaper(4, [
    { speaker: t('field.aomoriRoute.kanae'), text: t('field.aomoriRoute.izumikoCrossing') },
    { text: t('field.aomoriRoute.izumikoFollows') },
  ]);

export function aomoriTemporaryDeparture(game: GameState, map: string, region: string) {
  if (map !== 'aomori-field') return;
  if (region === 'sannai' && aomoriKagurabiPhase(game) === 'following') {
    return { game: setAomoriKagurabiPhase(game, 'departed'), key: 'field.aomoriOpening.kagurabiParts' };
  }
  if (region === 'tsugaru' && aomoriKodamaruPhase(game) === 'following') {
    return { game: setAomoriKodamaruPhase(game, 'departed'), key: 'field.aomoriOpening.kodamaruParts' };
  }
}

export async function presentAomoriTemporaryDeparture(
  field: Pick<AomoriStoryField, 'gs' | 'setGame' | 'talk'>,
  map: string,
  region: string,
  signal: AbortSignal,
): Promise<void> {
  const game = field.gs();
  const departure = game && aomoriTemporaryDeparture(game, map, region);
  if (!game || !departure) return;
  const showTown = region === 'sannai' && !hasSeenAomoriTownPaper(game);
  await field.talk([...(showTown ? aomoriTownPaper() : []), { text: t(departure.key) }]);
  signal.throwIfAborted();
  const current = field.gs();
  const completed = current && aomoriTemporaryDeparture(current, map, region);
  if (completed) field.setGame(showTown ? recordAomoriTownPaper(completed.game) : completed.game);
}

export function preloadAomoriRescueVisuals(
  scene: Phaser.Scene,
  content: ContentIndex | undefined,
  map: string,
): void {
  if (!map.startsWith('aomori-')) return;
  for (const id of [KAGURABI_ID, KODAMARU_ID, IZUMIKO_ID, SANNAI_RESCUE_ENEMY, TSUGARU_RESCUE_ENEMY])
    preloadMonsterVisual(scene, content, id);
}
