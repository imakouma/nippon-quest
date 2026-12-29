import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import acceptedAnswers from '../../content/shakai-answer-variants.json';
import { textInputScore, type TextInputPayload } from '../../src/questions/renderers/text-input/schema';
import type { ChoicePayload } from '../../src/questions/renderers/choice/schema';

const root = 'content/questions/';
const questions = readdirSync(root, { recursive: true })
  .map(String)
  .filter((file) => !file.startsWith('_samples/') && file.endsWith('.json'))
  .flatMap(
    (file) =>
      JSON.parse(readFileSync(root + file, 'utf8')) as {
        id: string;
        subject: string;
        type: string;
        payload: unknown;
        explanation?: string;
      }[],
  );

it('記入欄と正解が対応し、未変換の不等号が残っていない', () => {
  for (const q of questions) {
    expect(JSON.stringify([q.payload, q.explanation]), q.id).not.toMatch(/\\\\(?:lt|gt)\b/);
    if (q.type !== 'text-input') continue;
    const p = q.payload as TextInputPayload;
    const blanks = (p.template ?? '{{INPUT}}').match(/\{\{INPUT\}\}|[□▢]/g);
    expect(blanks?.length, q.id).toBe(p.answers.length);
    expect(textInputScore(p, p.answers, q.id), q.id).toBe(1);
  }
});

it('社会の記入問題は入力の指示があり、選ぶように指示するなら候補を示す', () => {
  for (const q of questions.filter((q) => q.subject === 'shakai' && q.type === 'text-input')) {
    const { prompt } = q.payload as TextInputPayload;
    expect(prompt, q.id).toMatch(/入力|答|書|かこう/);
    if (/えら(?:ぼう|んで)|選(?:\[えら\])?(?:ぼう|んで)/.test(prompt)) expect(prompt, q.id).toContain('【');
  }
});

it('表記の違いを認めても、他の海流・空欄・問題の答えと混同しない', () => {
  const id = 'legacy.shakai.g5.soc-5-2.b1d1b3ff15dc';
  const p = questions.find((q) => q.id === id)!.payload as TextInputPayload;
  const answers = ['黒潮', '対馬海流', '親潮', 'リマン海流'];
  expect(textInputScore(p, answers, id)).toBe(1);
  expect(textInputScore(p, ['親潮', '対馬海流', '黒潮', 'リマン海流'], id)).toBe(0.5);
  expect(textInputScore(p, answers, 'another')).toBe(0.5);
  const wartime = questions.find((q) => q.id.endsWith('5067bb562073'))!;
  const history = wartime.payload as TextInputPayload;
  expect(history.template).toContain('9日');
  expect(wartime.explanation).toMatch(/8日.*9日/);
  for (const name of ['ソ連', 'ソビエト連邦']) {
    expect(textInputScore(history, ['広島', '長崎', '原子爆弾', name], wartime.id)).toBe(1);
  }
});

it('熟語の中で音が変わるときは、語全体の読みを問う', () => {
  const readings = {
    大型: 'おおがた',
    経済: 'けいざい',
    掃除: 'そうじ',
    冬至: 'とうじ',
    骨折: 'こっせつ',
    圧縮: 'あっしゅく',
    皇后: 'こうごう',
  };
  for (const [word, reading] of Object.entries(readings)) {
    const matches = questions.filter(
      (q) =>
        q.subject === 'kokugo' &&
        q.type === 'choice' &&
        (q.payload as ChoicePayload).prompt.includes('（' + word + '）') &&
        (q.payload as ChoicePayload).prompt.includes('よみかた'),
    );
    expect(matches.length, word).toBeGreaterThan(0);
    for (const q of matches) {
      const p = q.payload as ChoicePayload;
      expect(p.choices.find((c) => c.id === p.answer)?.text, q.id).toBe(reading);
    }
  }
});

it('別解が実在する解答欄に対応し、指定した欄だけで正解になる', () => {
  for (const [id, entries] of Object.entries(acceptedAnswers)) {
    const question = questions.find((q) => q.id === id);
    expect(question, id).toMatchObject({ subject: 'shakai', type: 'text-input' });
    const p = question!.payload as TextInputPayload;
    for (const [original, alternatives] of Object.entries(entries)) {
      expect(
        p.answers.filter((answer) => answer === original),
        id,
      ).toHaveLength(1);
      const index = p.answers.indexOf(original);
      for (const alternative of alternatives) {
        const values = [...p.answers];
        values[index] = alternative;
        expect(textInputScore(p, values, id), id).toBe(1);
        expect(textInputScore(p, values), id).toBeLessThan(1);
        for (const other of p.answers.keys()) {
          if (other === index) continue;
          const misplaced = [...p.answers];
          misplaced[other] = alternative;
          expect(textInputScore(p, misplaced, id), id).toBeLessThan(1);
        }
      }
    }
  }
});

it('算数の全図に、その出題形式で読み込める説明がある', () => {
  const missing = [];
  for (const q of questions.filter((q) => q.subject === 'sansu')) {
    const p = q.payload as ChoicePayload | TextInputPayload;
    if (!p.promptImage || !['choice', 'text-input'].includes(q.type)) continue;
    const description = 'choices' in p ? p.promptSpeech : p.promptImageAlt;
    if (!description?.trim()) missing.push(q.id);
  }
  expect(missing).toEqual([]);
});

it('国語・算数の復習で、問題文と図と選択肢がすべて同じ出題を繰り返さない', () => {
  const seen = new Map<string, string>();
  const repeats = [];
  const normalize = (s = '') =>
    s
      .normalize('NFKC')
      .replace(/\[([^\]]+)\]/g, '')
      .trim()
      .replace(/\s+/g, ' ');
  for (const q of questions) {
    if (!['sansu', 'kokugo'].includes(q.subject) || !['choice', 'text-input'].includes(q.type)) continue;
    const p = q.payload as ChoicePayload | TextInputPayload;
    const key = JSON.stringify([
      q.subject,
      q.type,
      normalize(p.prompt),
      p.promptImage,
      'choices' in p
        ? [p.promptAudio, p.choices.map((c) => JSON.stringify([normalize(c.text), c.image, c.audio])).sort()]
        : [normalize(p.template), normalize(p.suffix)],
    ]);
    if (seen.has(key)) repeats.push([seen.get(key), q.id]);
    seen.set(key, q.id);
  }
  expect(repeats).toEqual([]);
});

it('分度器の二通りの読みを図に合わせ、324度の計算と対応させる', () => {
  const q = questions.find((q) => q.id === 'legacy.sansu.g4.math-4-4.5768659e076b')!;
  expect((q.payload as TextInputPayload).answers).toEqual(['324']);
  expect(q.explanation).toContain('180＋144＝324');
  expect(q.explanation).toContain('360−36＝324');
});
