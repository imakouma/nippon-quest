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
