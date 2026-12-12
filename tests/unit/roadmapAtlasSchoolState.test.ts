// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import type { RoadmapNode } from '../../src/shared/menuModel';

const units = {
  first: { name: 'ひらがな', before: [], count: 10, grade: 1 },
  next: { name: 'カタカナ', before: ['first'], count: 10, grade: 1 },
  later: { name: '次の学年', before: [], count: 10, grade: 2 },
};
const subject = { label: '国語', units, ids: Object.keys(units) };
const source = readFileSync('public/learning-atlas/unit-atlas.js', 'utf8');
const unitAtlas = runInNewContext(source + '\nwindow.unitAtlas', {
  window: {},
  document,
  ResizeObserver: class {
    observe() {}
  },
  requestAnimationFrame: () => {},
}) as (
  data: typeof subject,
  required: string[],
  solved: (id: string) => number,
  onUnit: () => void,
  schoolStates?: Record<string, RoadmapNode['state']>,
) => HTMLElement;
const solved = (id: string) => (id === 'first' ? 1 : 0);

test('本編の習熟で開いた単元と学年で閉じている単元を本編どおりに表示する', () => {
  const tree = unitAtlas(subject, ['first'], solved, () => {}, {
    first: 'cleared',
    next: 'open',
    later: 'locked',
  });
  expect(tree.querySelector('[data-unit="next"] .ua-lock')).toBeNull();
  expect(tree.querySelector('[data-unit="later"] .ua-lock')).not.toBeNull();
  // 学校の習熟で次に進めても、技の条件には引き続き全問の満点が必要。
  expect(tree.querySelector('[data-unit="first"].ua-needed')?.textContent).toContain('1 / 10問');
});

test('単独のモックでは問題のクリア数からロックを表示する', () => {
  const tree = unitAtlas(subject, [], solved, () => {});
  expect(tree.querySelector('[data-unit="next"] .ua-lock')).not.toBeNull();
  expect(tree.querySelector('[data-unit="later"] .ua-lock')).toBeNull();
});
