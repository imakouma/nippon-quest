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

export const izumikoApproach = [
  { speaker: 'カナエ', text: 'イズミコが 石の 上で 待ってる。手前の 足場まで 行ってみよう。' },
  { speaker: 'カナエ', text: '渡し場を ふさいでいる ワスレモノだ。コダマル、力を 貸して！' },
];
export const izumikoAfter = [
  { speaker: 'カナエ', text: '思い出した！ 流れが ゆるい ところから、ぬれていない 石を 一つずつ。' },
  { text: '岸に つくと、イズミコが そっと 水を はねさせた。小さく 笑って、こちらに ついてきた。' },
];

export function aomoriTemporaryDeparture(game: GameState, map: string, region: string) {
  if (map !== 'aomori-field') return;
  if (region === 'sannai' && aomoriKagurabiPhase(game) === 'following') {
    return { game: setAomoriKagurabiPhase(game, 'departed'), key: 'field.aomoriOpening.kagurabiParts' };
  }
  if (region === 'tsugaru' && aomoriKodamaruPhase(game) === 'following') {
    return { game: setAomoriKodamaruPhase(game, 'departed'), key: 'field.aomoriOpening.kodamaruParts' };
  }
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
