import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { GAME_PICTURES, gamePicture, toPictureUrl } from '../../src/questions/renderers/shared/gamePictures';
import {
  PICTURES,
  PICTURE_KEYS,
  pictureSvg,
  pictureUrl,
} from '../../src/questions/renderers/shared/pictures';
import { pictureWordPayloadSchema } from '../../src/questions/renderers/picture-word/schema';

it('本編に含める絵は、問題とサンプルが参照する全キーと一致する', () => {
  const root = 'content/questions';
  const used = new Set<string>();
  for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.json')) continue;
    JSON.parse(readFileSync(join(root, file), 'utf8'), (key, value: unknown) => {
      if (key === 'picture' && typeof value === 'string') used.add(value);
      return value;
    });
  }
  expect(Object.keys(GAME_PICTURES).sort(), '絵を追加・削除したときは gamePictures.ts も更新する').toEqual(
    [...used].sort(),
  );
});

it('問題レビュー・作問で使う全キーと絵を維持し、本編の絵も同じ内容で描画する', () => {
  expect(Object.keys(PICTURES)).toEqual(PICTURE_KEYS);
  for (const picture of PICTURE_KEYS) {
    const example = {
      picture,
      words: [
        { id: 'a', text: 'apple' },
        { id: 'b', text: 'dog' },
      ],
      answer: 'a',
    };
    expect(pictureWordPayloadSchema.parse(example).picture).toBe(picture);
    expect(pictureSvg(picture)).toContain('<path');
    const source = gamePicture(picture);
    if (source) expect(toPictureUrl(source), picture).toBe(pictureUrl(picture));
  }
});
