/** 保存・作問用の全キー。絵を読み込まずに従来の順序でスキーマを作る。 */
export const PICTURE_KEYS = [
  'apple',
  'banana',
  'grapes',
  'orange',
  'peach',
  'strawberry',
  'lemon',
  'cherry',
  'melon',
  'dog',
  'cat',
  'rabbit',
  'bird',
  'pig',
  'bear',
  'elephant',
  'frog',
  'fish',
  'crab',
  'octopus',
  'whale',
  'turtle',
  'starfish',
] as const;

export type PictureKey = (typeof PICTURE_KEYS)[number];
