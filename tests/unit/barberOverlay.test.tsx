// @vitest-environment jsdom
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import ja from '../../content/i18n/ja.json';
import { createNewGame } from '../../src/core/state/newGame';
import { barberRows } from '../../src/scenes/overworld/menuEntries';
import { TownOverlay, type TownRow } from '../../src/ui/field/TownOverlay';
import { setDictionary } from '../../src/ui/i18n';
import { show3dError } from '../../src/ui/require3d';

vi.mock('../../src/ui/PixelIcon', () => ({ PixelIcon: () => null }));
vi.mock('../../src/ui/require3d', () => ({ show3dError: vi.fn() }));

const rows: TownRow[] = [
  { key: 'look:hair:0', name: 'かみ：いま', tag: '✓', lines: [], action: null },
  { key: 'look:hair:1', name: 'かみ：あたらしい', lines: [], action: { label: '30Gで かえる', ok: true } },
];
afterEach(() => render(null, document.body));

it('床屋限定の髪型4つと髪色4つを示し、試着だけでは支払わない', async () => {
  setDictionary(ja);
  const game = createNewGame({ name: 'テスト', grade: 3 }, 1_000);
  const onAct = vi.fn();
  await act(() =>
    render(
      h(TownOverlay, {
        title: '床屋',
        icon: 'role-barber',
        gold: 30,
        rows: barberRows(game, 30),
        empty: '',
        message: null,
        onAct,
        onClose: vi.fn(),
      }),
      document.body,
    ),
  );
  const groups = document.querySelectorAll('.nq-barber-options');
  expect(groups).toHaveLength(2);
  expect(show3dError).toHaveBeenCalledOnce();
  expect(document.querySelector('.nq-barber-preview img, .nq-barber-choice img')).toBeNull();
  expect(document.querySelectorAll('.nq-barber-shape-name')).toHaveLength(8);
  const choices = [...document.querySelectorAll<HTMLButtonElement>('.nq-barber-choice')];
  expect(choices.filter((button) => button.style.backgroundColor)).toHaveLength(12);
  expect(
    choices
      .filter((button) => button.hasAttribute('aria-describedby'))
      .map((button) => Number(button.dataset.rowIndex)),
  ).toEqual([8, 9, 10, 11, 16, 17, 18, 19]);
  expect(document.querySelector('#nq-barber-exclusive')?.textContent).toContain(ja.field.barberExclusive);
  for (const [key, index] of [
    ['ArrowDown', 7],
    ['ArrowDown', 13],
    ['ArrowLeft', 12],
    ['ArrowLeft', 15],
    ['ArrowDown', 19],
    ['ArrowDown', 5],
    ['ArrowUp', 19],
  ] as const) {
    await act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key }));
    });
    expect(document.activeElement).toBe(choices[index]);
  }
  for (const index of [11, 19]) {
    const option = choices[index]!;
    await act(() => option.click());
    expect(option.getAttribute('aria-current')).toBe('true');
    expect(document.querySelector('.nq-barber-name')?.textContent).toBe(option.getAttribute('aria-label'));
  }
  expect(onAct).not.toHaveBeenCalled();
  await act(() => document.querySelector<HTMLButtonElement>('.nq-barber-apply')!.click());
  expect(onAct).toHaveBeenCalledExactlyOnceWith('look:hairStyle:7');
});

it('候補を選び直しても支払わず、確定ボタンだけで変更する', async () => {
  setDictionary(ja);
  const onAct = vi.fn();
  const onClose = vi.fn();
  await act(() =>
    render(
      h(TownOverlay, {
        title: '床屋',
        icon: 'role-barber',
        gold: 30,
        rows,
        empty: '',
        message: null,
        keys: '',
        onAct,
        onClose,
      }),
      document.body,
    ),
  );
  const choice = document.querySelectorAll<HTMLButtonElement>('.nq-barber-choice')[1]!;
  await act(() => {
    choice.dispatchEvent(new Event('pointerenter'));
  });
  expect(choice.hasAttribute('aria-current')).toBe(false);
  await act(() => choice.click());
  await act(() => choice.click());
  const first = document.querySelector<HTMLButtonElement>('.nq-barber-choice')!;
  await act(() => first.click());
  await act(() => {
    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true }));
  });
  expect(document.activeElement).toBe(choice);
  expect(choice.getAttribute('aria-current')).toBe('true');
  expect(onAct).not.toHaveBeenCalled();
  await act(() => document.querySelector<HTMLButtonElement>('.nq-barber-apply')!.click());
  expect(onAct).toHaveBeenCalledExactlyOnceWith('look:hair:1');
});
