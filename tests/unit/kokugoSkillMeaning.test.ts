import { expect, it } from 'vitest';
import assignments from '../../content/kokugo-skill-assignments.json';

it('文法、読解、作文、語彙を内容に合う技へ割り当てる', () => {
  const table: Readonly<Record<string, string>> = assignments;
  expect(table['legacy.kokugo.g1.jpn-1-3.5a0da1ada651']).toBe('sk-bun-no-tsubasa');
  expect(table['legacy.kokugo.g1.jpn-1-3.0f1682126b5b']).toBe('sk-bun-no-tsubasa');
  expect(table['legacy.kokugo.g1.jpn-1-3.7fe1fb6ce079']).toBe('sk-bun-no-tsubasa');
  expect(table['legacy.kokugo.g1.jpn-1-4.e1e0a6a0dfc6']).toBe('sk-kokugo-1-express');
  expect(table['legacy.kokugo.g2.jpn-2-3.1810bf465df2']).toBe('sk-kokugo-2-sentence');
  expect(table['legacy.kokugo.g3.jpn-3-4.1bc2578e027c']).toBe('sk-kokugo-3-reading');
  expect(table['legacy.kokugo.g3.jpn-3-4.3db9ddb200e1']).toBe('sk-kokugo-3-sentence');
  expect(table['legacy.kokugo.g3.jpn-3-5.6c0982d8db5a']).toBe('sk-kokugo-3-words');
  expect(table['legacy.kokugo.g4.jpn-4-2.05e003899b84']).toBe('sk-kokugo-4-sentence');
  expect(table['legacy.kokugo.g4.jpn-4-35.f86da340802e']).toBe('sk-kokugo-4-words');
  expect(table['legacy.kokugo.g4.jpn-4-29.090bb8d834b4']).toBe('sk-kokugo-4-readkanji');
  expect(table['source.kokugo.g5.jpn-5-3.b8fc84548a85']).toBe('sk-kokugo-5-express');
  expect(table['legacy.kokugo.g6.jpn-6-4.55954b3412ec']).toBe('sk-kokugo-6-express');
});
