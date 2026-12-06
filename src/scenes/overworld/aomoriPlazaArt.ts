import type { StoryCompanionId } from '../../core/progression/storyCompanion';

const art = `${import.meta.env.BASE_URL}story/aomori/paper/`;

export const aomoriPlazaReunionArt = `${art}23.webp`;

export function aomoriPlazaPartnerArt(id: StoryCompanionId): string {
  return `${art}variants/plaza-pairing-${id.slice('iwate-'.length)}.webp`;
}

export function aomoriPlazaChallengeArt(id: StoryCompanionId): string {
  return id === 'iwate-kagurabi' ? `${art}6.webp` : `${art}variants/6-${id.slice('iwate-'.length)}.webp`;
}
