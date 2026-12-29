/** Existing palette indices for Haru's model sheet. Saved selections take precedence. */
export const HARU_APPEARANCE = {
  hair: 1,
  skin: 1,
  cloth: 5,
  hairStyle: 0,
  eyes: 0,
  eyeColor: 0,
  faceShape: 0,
} as const;

export const HARU_BODY_TYPE_COUNT = 4;

// Indices 0–3 and 0–7 belong to the original setup. The barber appends choices.
export const STARTER_HAIR_STYLE_COUNT = 4;
export const STARTER_HAIR_COLOR_COUNT = 8;
export const BARBER_HAIR_COLORS = ['#e782a0', '#62b6e6', '#56c7ab', '#ece8dc'] as const;
export const BARBER_HAIR_STYLE_COUNT = STARTER_HAIR_STYLE_COUNT + 4;
export const BARBER_HAIR_COLOR_COUNT = STARTER_HAIR_COLOR_COUNT + BARBER_HAIR_COLORS.length;
