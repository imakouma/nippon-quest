import type { ContentIndex } from '../../core/content/loader';
import { arenaPrize, isArenaRivalDefeated } from '../../core/progression/arena';
import type { GameState } from '../../core/state/schema';
import type { DialogueLine } from '../../ui/dialogue';
import { t } from '../../ui/i18n';

export async function chooseArenaRival(
  content: ContentIndex,
  gs: GameState | undefined,
  speaker: string,
  lines: DialogueLine[],
  {
    choose,
    talk,
  }: {
    choose: (dialogue: DialogueLine[], choices: string[]) => Promise<number>;
    talk: (dialogue: DialogueLine[]) => Promise<void>;
  },
) {
  const all = [...content.rivals.values()].filter((rival) => rival.monsters.length > 0);
  // たおした あいては ちょうせん できない（負けたら また ちょうせんできる）
  const rivals = gs ? all.filter((rival) => !isArenaRivalDefeated(gs, rival.id)) : all;
  if (!rivals.length) {
    await talk([
      ...lines,
      { speaker, text: t(all.length ? 'field.townArenaAllDefeated' : 'field.townArenaNoRival') },
    ]);
    return null;
  }
  const choice = await choose(
    [...lines, { speaker, text: t('field.townArenaAsk') }],
    [
      ...rivals.map((rival) =>
        t('field.townArenaRival', {
          name: rival.name,
          level: rival.heroLevel,
          n: arenaPrize(rival.heroLevel),
        }),
      ),
      t('ui.cancel'),
    ],
  );
  return rivals[choice] ?? null;
}
