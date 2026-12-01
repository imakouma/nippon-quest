import { aomoriKodamaruPhase, KODAMARU_ID } from '../../core/progression/aomoriKodamaru';
import type Phaser from 'phaser';
import type { Monster } from '../../core/content/schemas';
import { aomoriKagurabiPhase } from '../../core/progression/aomoriKagurabi';
import { FIELD_ELEVATION_DATA_KEY } from '../../core/world/terrainElevation';
import type { Dir } from '../../rendering/characters';
import { ensureMonsterTexture } from '../battle/monsterStage';
import { completeAomoriFirstWild, isAomoriFirstWildPending } from '../../core/progression/battleTutorial';
import type { GameState } from '../../core/state/schema';
import type { DialogueLine } from '../../ui/dialogue';
import { t } from '../../ui/i18n';
import type { BattleEndPayload, BattleSceneData } from '../battle/contracts';

export function aomoriFirstWild(mapKey: string, game: GameState): BattleSceneData | null {
  if (mapKey !== 'aomori-field' || !isAomoriFirstWildPending(game)) return null;
  return { enemyId: 'aomori-ringoron', level: 1, zone: 'field', ground: 'grass' };
}

interface OpeningBattleField {
  gs(): GameState | undefined;
  talk(lines: DialogueLine[]): Promise<void>;
  setGame(game: GameState): void;
}

export async function finishAomoriFirstWild(
  outcome: BattleEndPayload['outcome'],
  field: OpeningBattleField,
): Promise<void> {
  const game = field.gs();
  if (!game || !isAomoriFirstWildPending(game)) return;
  if (outcome === 'defeat') {
    await field.talk([{ speaker: t('field.prologueFairy'), text: t('field.aomoriOpening.retry') }]);
  }
  if (outcome !== 'victory') return;
  await field.talk([{ text: t('field.aomoriOpening.kanaeCall') }]);
  const current = field.gs();
  if (current) field.setGame(completeAomoriFirstWild(current));
}

export function kagurabiRescueLines(): DialogueLine[] {
  return [
    { speaker: t('field.aomoriOpening.traveler'), text: t('field.aomoriOpening.kanaeRecognizes') },
    { speaker: t('field.aomoriOpening.kagurabi'), text: t('field.aomoriOpening.kagurabiProtects') },
    { speaker: t('field.aomoriOpening.traveler'), text: t('field.aomoriOpening.kanaeAsksHelp') },
  ];
}

export function kagurabiVictoryLines(): DialogueLine[] {
  return [
    { text: t('field.aomoriOpening.lightReturns') },
    { speaker: t('field.aomoriOpening.kanae'), text: t('field.aomoriOpening.kanaeRemembersSign') },
    { speaker: t('field.aomoriOpening.kanae'), text: t('field.aomoriOpening.kanaeIntroduction') },
    { speaker: t('field.prologueFairy'), text: t('field.aomoriOpening.wasuremono') },
    { text: t('field.aomoriOpening.kagurabiFollows') },
  ];
}

export function positionKagurabiFollower(options: {
  scene: Phaser.Scene;
  game: GameState;
  player: Phaser.GameObjects.Sprite;
  facing: Dir;
  delta: number;
  mapKey: string;
  region: string | null;
  sprite: Phaser.GameObjects.Image | undefined;
  definition: Monster | undefined;
}): Phaser.GameObjects.Image | undefined {
  const { scene, game, player, facing, delta, mapKey, region, sprite, definition } = options;
  const sannai = definition?.id === KODAMARU_ID;
  const following = sannai
    ? aomoriKodamaruPhase(game) === 'following' && mapKey === 'aomori-field' && region === 'sannai'
    : aomoriKagurabiPhase(game) === 'following' &&
      (mapKey === 'aomori-town' || (mapKey === 'aomori-field' && region === 'nebuta'));
  if (!definition || !following) {
    sprite?.destroy();
    return;
  }
  const texture = ensureMonsterTexture(scene.textures, definition, definition.element, 32, false);
  if (sprite && sprite.texture.key !== texture) sprite.destroy();
  const guest =
    (sprite?.active ? sprite : undefined) ??
    scene.add.image(player.x, player.y, texture).setDisplaySize(22, 22);
  const x = player.x + (facing === 'right' ? -14 : 14);
  const y = player.y + 5;
  const ratio = 1 - Math.exp(-delta / 100);
  guest.setPosition(guest.x + (x - guest.x) * ratio, guest.y + (y - guest.y) * ratio);
  guest.setData(FIELD_ELEVATION_DATA_KEY, player.getData(FIELD_ELEVATION_DATA_KEY));
  return guest.setDepth(guest.y);
}

export function kodamaruRescueLines(): DialogueLine[] {
  return ['sannaiKanae', 'sannaiKagurabi', 'sannaiChoice'].map((key) => ({
    text: t(`field.aomoriOpening.${key}`),
  }));
}

export async function completeKodamaruStory(field: {
  talk(lines: DialogueLine[]): Promise<void>;
  choose(lines: DialogueLine[], choices: string[]): Promise<number>;
}): Promise<void> {
  const text = (key: string) => t(`field.aomoriOpening.${key}`);
  await field.talk([{ speaker: text('kanae'), text: text('kodamaruMemory') }]);
  while (
    (await field.choose(
      [{ speaker: text('kanae'), text: text('kodamaruChooseBranch') }],
      [text('kodamaruLongBranch'), text('kodamaruShortBranch')],
    )) === 1
  )
    await field.talk([{ speaker: text('kanae'), text: text('kodamaruTryBranch') }]);
  await field.talk([{ text: text('kodamaruFollows') }]);
}
