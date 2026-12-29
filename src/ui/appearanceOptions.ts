import { HERO_CLOTH, HERO_HAIR, HERO_SKIN } from '../rendering/characters';
import { HERO_IRIS_COLORS } from '../rendering/heroHighDetail';

export const PALETTES = { hair: HERO_HAIR, skin: HERO_SKIN, cloth: HERO_CLOTH, eyeColor: HERO_IRIS_COLORS };
export const STEPS = [
  { label: 'body', parts: ['bodyType'] },
  { label: 'hair', parts: ['hairStyle', 'hair'] },
  { label: 'eyes', parts: ['eyes', 'eyeColor'] },
  { label: 'face', parts: ['faceShape', 'skin'] },
  { label: 'cloth', parts: ['cloth'] },
] as const;
