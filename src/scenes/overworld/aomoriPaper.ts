import { AOMORI_MUSUBI_WILD } from '../../core/progression/aomoriKodamaru';
import { storyCompanionId } from '../../core/progression/storyCompanion';
import additions from '../../../content/story/aomori-paper-additions.json';
import type { GameState } from '../../core/state/schema';
import { markDone } from '../../core/progression/eventReward';
import type { DialogueLine } from '../../ui/dialogue';

export function aomoriPaperImage(scene: number): string {
  const opening = { 16: 'town', 17: 'orchard', 18: 'harbor' } as const;
  const existing = opening[scene as keyof typeof opening];
  return `${import.meta.env.BASE_URL}story/aomori/${existing ?? `paper/${scene}`}.webp`;
}

export const AOMORI_REGIONAL_PAPER_VARIANTS = [
  9, 10, 11, 12, 13, 14, 15, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46,
  47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73,
  74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 183,
] as const;
type RegionalPaperVariant = (typeof AOMORI_REGIONAL_PAPER_VARIANTS)[number];

export function isAomoriRegionalPaperVariant(scene: number): scene is RegionalPaperVariant {
  return AOMORI_REGIONAL_PAPER_VARIANTS.some((id) => id === scene);
}

/** Use the selected partner and the encounter's actual recruit, rather than the fixture cast. */
export function aomoriBranchIllustration(
  scene: RegionalPaperVariant | 6 | 7 | 8 | 24 | 25 | 26 | 89 | 90 | 184,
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

export function aomoriPaper(scene: number, lines: DialogueLine[]): DialogueLine[] {
  return illustratedAomoriLines(aomoriPaperImage(scene), lines);
}

export function aomoriRegionalPaper(scene: number, lines: DialogueLine[], game?: GameState): DialogueLine[] {
  return game && isAomoriRegionalPaperVariant(scene)
    ? illustratedAomoriLines(aomoriBranchIllustration(scene, game), lines)
    : aomoriPaper(scene, lines);
}

export function aomoriPaperAddition(scene: 181 | 182 | 183 | 184, game?: GameState): DialogueLine[] {
  return aomoriRegionalPaper(
    scene,
    additions[scene].map(({ speaker, line }) => ({ speaker, text: line })),
    game,
  );
}

const townScenesEvent = 'story.aomori.nebuta-paper';

export function hasSeenAomoriTownPaper(game: GameState): boolean {
  return game.progress.eventsDone.includes(townScenesEvent);
}

export function recordAomoriTownPaper(game: GameState): GameState {
  return markDone(game, { eventId: townScenesEvent });
}

export function aomoriTownPaper(): DialogueLine[] {
  return [...aomoriPaperAddition(181), ...aomoriPaperAddition(182)];
}
