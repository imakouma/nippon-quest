import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { stripRuby } from '../../src/ui/ruby';
import { choicePayloadSchema } from '../../src/questions/renderers/choice/schema';
type Question = {
  id: string;
  payload: { prompt: string; promptSpeech?: string; choices: { id: string; text: string }[]; answer: string };
  explanation: string;
};
const questions = readdirSync('content/questions/kokugo', { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(`content/questions/kokugo/${f}`, 'utf8')) as Question[]);
const get = (suffix: string) => questions.find((q) => q.id.endsWith(suffix))!;
const plain = (s: string) => stripRuby(s, 'kanji');
const correct = (q: Question) => plain(q.payload.choices.find((c) => c.id === q.payload.answer)!.text);
describe('通常国語の内容修復', () => {
  it('俳句の五七五と選択肢の一意性', () => {
    const q = get('5b85d888629e');
    expect(correct(q)).toBe('赤とんぼ／筑波に雲も／なかりけり');
    expect(new Set(q.payload.choices.map((c) => plain(c.text))).size).toBe(q.payload.choices.length);
    expect(q.explanation).toContain('つくばにくもも');
  });
  it('修飾語と慣用句に意味の選択条件がある', () => {
    expect(plain(get('0cc07d0d5f15').payload.prompt)).toContain('だれがかいた');
    expect(plain(get('1f16714e5787').payload.prompt)).toContain('心配事');
    expect(plain(get('6fadfdbd1ab8').payload.prompt)).toContain('秘密');
  });
  it('尊敬語と三字熟語の正答が一つ', () => {
    const q = get('c4d48e6fc1be');
    expect(correct(q)).toBe('ご覧になる');
    expect(q.payload.choices.some((c) => plain(c.text) === '見られる')).toBe(false);
    const c = get('6739f15cc737');
    expect(c.payload.choices.filter((v) => /^[一-龠]{3}$/.test(plain(v.text))).map((v) => v.id)).toEqual([
      c.payload.answer,
    ]);
  });
  it('香りの修飾先を明確な書換えで問う', () => {
    const q = get('7b996e125db0');
    expect(plain(q.payload.prompt)).toContain('書き直');
    expect(correct(q)).toBe('いい香りのするケーキ屋さんがあり、その店の花がすてきだ。');
  });
  const ids = [
    '2f10f53b2af5',
    '79f54db33e7d',
    '848362467da6',
    '4088987de6cc',
    '4d362455242a',
    'b4394c8a3140',
    'b7adfb821ddb',
    'c7c16f373027',
    '1bc2578e027c',
    '6c6faa38d290',
    '72fbcbc2c72f',
    'd2c8f30eef1d',
    '51a081fff200',
    '530cc8361ed8',
    '98feb53edf80',
    'c4499447c517',
    'e392172ca672',
    '6b30823de3da',
    '70d7c5b1832e',
    '6d99d371877a',
    '8a4784d5eb93',
  ];
  it.each(ids)('%s は自作の本文があり、省略された原文を要求しない', (id) => {
    const q = get(id);
    expect(plain(q.payload.prompt)).toContain('練習用の短文');
    expect(q.payload.prompt.split('\n\n').length).toBeGreaterThanOrEqual(3);
    expect(q.payload.prompt).not.toContain('…');
    if (q.payload.promptSpeech) expect(q.payload.promptSpeech).toBe(stripRuby(q.payload.prompt, 'kana'));
  });
  it('指示先・理由・因果の根拠を本文に含む', () => {
    expect(plain(get('848362467da6').payload.prompt)).toContain('分けてくれた気持ち');
    expect(plain(get('b7adfb821ddb').payload.prompt)).toContain('陸上競技');
    expect(plain(get('c7c16f373027').payload.prompt)).toContain('走る、とぶ、投げる');
    expect(plain(get('70d7c5b1832e').payload.prompt)).toContain('架空の観察記録');
    const heat = plain(get('6b30823de3da').payload.prompt);
    expect(heat).toContain('アスファルトの地面');
    expect(heat).toContain('エアコン');
    expect(heat).not.toContain('現象（温だん化）');
  });
});

it('全修正問はchoice契約・Ruby・読み上げ整合を満たす', () => {
  const repaired = [
    '5b85d888629e',
    '0cc07d0d5f15',
    '1f16714e5787',
    '6fadfdbd1ab8',
    'c4d48e6fc1be',
    '6739f15cc737',
    '7b996e125db0',
    '2f10f53b2af5',
    '79f54db33e7d',
    '848362467da6',
    '4088987de6cc',
    '4d362455242a',
    'b4394c8a3140',
    'b7adfb821ddb',
    'c7c16f373027',
    '1bc2578e027c',
    '6c6faa38d290',
    '72fbcbc2c72f',
    'd2c8f30eef1d',
    '51a081fff200',
    '530cc8361ed8',
    '98feb53edf80',
    'c4499447c517',
    'e392172ca672',
    '6b30823de3da',
    '70d7c5b1832e',
    '6d99d371877a',
    '8a4784d5eb93',
  ];
  for (const id of repaired) {
    const q = get(id);
    expect(choicePayloadSchema.safeParse(q.payload).success, id).toBe(true);
    expect(new Set(q.payload.choices.map((c) => plain(c.text))).size, id).toBe(q.payload.choices.length);
    for (const text of [q.payload.prompt, q.explanation, ...q.payload.choices.map((c) => c.text)]) {
      expect(text.replace(/[一-龠々]+\[[^\]]+\]/g, ''), id).not.toMatch(/[一-龠々]/);
    }
    if (q.payload.promptSpeech) expect(q.payload.promptSpeech, id).toBe(stripRuby(q.payload.prompt, 'kana'));
  }
});

it('shuffle付き修飾問題の解説は選択肢の順番でなく文を指す', () => {
  const q = get('7b996e125db0');
  expect(plain(q.explanation)).not.toMatch(/一つ目|二つ目|最初の選択肢|最後の選択肢/);
  expect(plain(q.explanation)).toContain('いい香りのするケーキ屋さんがあり');
  expect(plain(q.explanation)).toContain('いい香りのする花');
});
