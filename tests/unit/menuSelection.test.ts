import { describe, expect, it } from 'vitest';
import type { MenuEntry } from '../../src/shared/menuModel';
import { initialMenuIndex } from '../../src/ui/field/menuSelection';

const entry = (key: string, group: string, known = false): MenuEntry => ({
  key,
  name: key,
  group,
  known,
  lines: [],
});
const entries = [
  entry('a', 'north'),
  entry('b', 'north', true),
  entry('c', 'east'),
  entry('d', 'east', true),
  entry('e', 'west'),
];

describe('図鑑の初期選択', () => {
  it('明示した項目を未発見でも優先し、指定がなければ最初の発見済みを選ぶ', () => {
    expect(initialMenuIndex('monsters', entries, { focusKey: 'c' })).toBe(2);
    expect(initialMenuIndex('monsters', entries)).toBe(1);
    expect(initialMenuIndex('monsters', entries, { focusKey: 'missing' })).toBe(1);
  });

  it('選んだ地方の発見済み、なければ地方の先頭を全体の位置で返す', () => {
    expect(initialMenuIndex('monsters', entries, { group: 'east' })).toBe(3);
    expect(initialMenuIndex('monsters', entries, { group: 'west' })).toBe(4);
    expect(initialMenuIndex('monsters', [])).toBe(0);
  });

  it('おたからやロードマップの選択順は変えない', () => {
    expect(initialMenuIndex('specialties', entries, { group: 'east' })).toBe(2);
    expect(initialMenuIndex('roadmap', entries)).toBe(0);
    expect(initialMenuIndex('roadmap', entries, { focusKey: 'd' })).toBe(3);
  });
});
