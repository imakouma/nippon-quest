import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

type Question = { id: string; unit: string };
const corrected = {
  'source.kokugo.g5.jpn-5-1.ff233b523375': 'kokugo.g5.writing-with-evidence',
  'source.kokugo.g5.jpn-5-1.0404203998b7': 'kokugo.g5.writing-with-evidence',
  'source.kokugo.g5.jpn-5-1.c49ae7d83d53': 'kokugo.g5.writing-with-evidence',
  'source.kokugo.g6.jpn-6-1.0b6878ef363b': 'kokugo.g6.writing-quotation-argument',
  'source.kokugo.g6.jpn-6-1.71679bdc96e2': 'kokugo.g6.writing-quotation-argument',
  'source.kokugo.g6.jpn-6-1.68ef1a89a601': 'kokugo.g6.discussion-consensus',
  'source.kokugo.g6.jpn-6-1.7f0ac7b47b32': 'kokugo.g6.writing-quotation-argument',
} as const;

function read<T>(name: string): T {
  return JSON.parse(readFileSync(join(process.cwd(), 'content', name), 'utf8')) as T;
}

describe('小5・小6の国語', () => {
  const { questions } = read<{ questions: string[] }>('manifest.json');
  const source = questions
    .filter((f) => /^questions\/kokugo\/g[56]\//.test(f))
    .flatMap((f) => read<Question[]>(f));
  const roadmap = read<Record<string, string[]>>('subject-roadmap-questions.json');
  const kanji = read<{ groups: { basic: string[]; standard: string[]; applied: string[] }[] }>(
    'review/kanji-order.json',
  );
  const kanjiIds = kanji.groups.flatMap((group) => [...group.basic, ...group.standard, ...group.applied]);

  it.each(Object.entries(corrected))('作文と話合いを漢字に混ぜない %s', (id, unit) => {
    expect(source.filter((q) => q.id === id).map((q) => q.unit)).toEqual([unit]);
    expect(Object.keys(roadmap).filter((key) => roadmap[key]?.includes(id))).toEqual([unit]);
    expect(kanjiIds).not.toContain(id);
  });
});
