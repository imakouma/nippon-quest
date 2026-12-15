import type { Subject } from '../../core/content/schemas';
import { choicePayloadSchema, type ChoicePayload } from '../../questions/renderers/choice/schema';
import { stripRuby } from '../../ui/ruby';
import kokugo from '../../../content/questions/kokugo/g1/kotoba-asobi/set-001.json';
import sansu from '../../../content/questions/sansu/g1/tashizan/set-001.json';
import seikatsu from '../../../content/questions/seikatsu/g1/legacy-cur-1801-04/set-001.json';
import rika from '../../../content/questions/rika/g3/legacy-cur-1503-01/set-001.json';

function select(rows: { id: string; type: string; payload: unknown }[], ids: string[]) {
  return ids.map((id) => {
    const row = rows.find((question) => question.id === id);
    if (row?.type !== 'choice') throw new Error(`Missing orchard choice: ${id}`);
    return choicePayloadSchema.parse(row.payload);
  });
}

// These questions are self-contained without the optional illustrations and narration.
const pools: Partial<Record<Subject, ChoicePayload[]>> = {
  kokugo: select(kokugo, [
    'kokugo.g1.kotoba-asobi.0001',
    'kokugo.g1.kotoba-asobi.0003',
    'kokugo.g1.kotoba-asobi.0006',
  ]),
  sansu: select(sansu, ['sansu.g1.tashizan.0001', 'sansu.g1.tashizan.0003', 'sansu.g1.tashizan.0005']),
  seikatsu: select(seikatsu, [
    'legacy.seikatsu.g1.cur-1801-04.ff3454a52a19',
    'legacy.seikatsu.g1.cur-1801-04.7ef27b5e5fc6',
    'legacy.seikatsu.g1.cur-1801-04.a0ef27d9c65e',
  ]),
  rika: select(rika, [
    'legacy.rika.g3.cur-1503-01.ed5938dc69a7',
    'legacy.rika.g3.cur-1503-01.a2fd99d450a9',
    'legacy.rika.g3.cur-1503-01.af8a2ed18e73',
  ]),
};

export function orchardQuestion(subject: Subject, turn: number) {
  const pool = pools[subject];
  if (!pool) throw new Error(`Unsupported orchard subject: ${subject}`);
  // Three questions and four positions give each answer all four slots over twelve turns.
  const index = Math.max(0, turn - 1);
  const { prompt, choices, answer } = pool[index % pool.length]!;
  const shift = index % choices.length;
  const rotated = [...choices.slice(shift), ...choices.slice(0, shift)];
  return {
    prompt: stripRuby(prompt, 'kana'),
    choices: rotated.map(({ text }) => stripRuby(text!, 'kana')),
    correctIndex: rotated.findIndex((choice) => choice.id === answer),
  };
}
