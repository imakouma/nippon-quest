import { AOMORI_MUSUBI_WILD } from '../../core/progression/aomoriKodamaru';
import { storyCompanionId } from '../../core/progression/storyCompanion';
import type { GameState } from '../../core/state/schema';
import type { DialogueLine } from '../../ui/dialogue';

function aomoriPaperImage(scene: number): string {
  return `${import.meta.env.BASE_URL}story/aomori/paper/${scene}.webp`;
}

/** Use the selected partner and the encounter's actual recruit, rather than the fixture cast. */
export function aomoriBranchIllustration(
  scene: 6 | 7 | 8 | 24 | 25 | 26,
  game: GameState,
  recruitId?: string,
): string {
  const partnerId = storyCompanionId(game);
  if (!partnerId) return aomoriPaperImage(scene === 8 ? 6 : scene);
  const partner = partnerId.slice('iwate-'.length);
  const base = `${import.meta.env.BASE_URL}story/aomori/paper/variants/`;
  if (scene === 8 && !recruitId) return `${base}8-${partner}-solo.webp`;
  if (scene === 8 || scene === 25) {
    if (!recruitId || !AOMORI_MUSUBI_WILD.some((id) => id === recruitId))
      return scene === 8 ? aomoriBranchIllustration(6, game) : aomoriPaperImage(scene);
    if (partner === 'kagurabi' && recruitId === 'aomori-ringoron') return aomoriPaperImage(scene);
    return `${base}${scene}-${partner}-${recruitId.slice('aomori-'.length)}.webp`;
  }
  return partner === 'kagurabi' ? aomoriPaperImage(scene) : `${base}${scene}-${partner}.webp`;
}

export function illustratedAomoriLines(illustration: string, lines: DialogueLine[]): DialogueLine[] {
  return lines.map((line) => ({ ...line, illustration }));
}
