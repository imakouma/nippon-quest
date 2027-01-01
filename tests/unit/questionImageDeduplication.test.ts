import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { duplicateQuestionImages, sharedQuestionImages } from '../../scripts/dedupe-question-images';

it('教材用画像は問題とサンプルを通して同じ内容に一つのパスを使う', () => {
  const root = 'content/questions';
  const sets = readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.json'))
    .map((name) => JSON.parse(readFileSync(join(root, name), 'utf8')) as unknown);
  expect([...duplicateQuestionImages([...sets, 'questions/eigo/apple.png'])]).toEqual([]);
});

it('再生成時も同一の絵を統一し、説明・別の絵・元の参照は保つ', () => {
  const first = 'questions/kokugo/visuals/g5-teacher-coming.svg';
  const other = 'questions/kokugo/visuals/g5-teacher-speaking.svg';
  const copy = 'questions/kokugo/visuals/g6-teacher-coming.svg';
  const original = {
    promptImage: copy,
    prompt: '説明 ' + copy,
    choices: [{ image: other }, { image: first }],
  };
  const output = JSON.stringify(original, sharedQuestionImages(original));
  expect(JSON.parse(output)).toEqual({ ...original, promptImage: first });
  expect(original.promptImage).toBe(copy);
});

it('教材画像の範囲から外れるパスを読み込まない', () => {
  expect(() => duplicateQuestionImages(['questions/../../outside.png'])).toThrow('パスが不正');
});

it('図形が同一の教材は読み上げ文に元の説明がある場合だけ画像を共用する', () => {
  const first = 'questions/sansu/g1/visuals/count-apples-3.svg';
  const split = 'questions/sansu/g1/visuals/split-3.svg';
  const promptSpeech = '3 を わけよう。りんごが 3こ。2つの まとまりに わけて かんがえましょう。';
  const question = { type: 'choice', payload: { promptImage: split, promptSpeech } };
  const share = sharedQuestionImages([first, question]);
  expect(JSON.parse(JSON.stringify(question, share)).payload).toEqual({ promptImage: first, promptSpeech });
  expect(duplicateQuestionImages([first, question, split]).size).toBe(0);
  expect(
    duplicateQuestionImages([
      first,
      { type: 'choice', payload: { promptImage: split, promptSpeech: '3 を わけよう' } },
    ]).size,
  ).toBe(0);
});
