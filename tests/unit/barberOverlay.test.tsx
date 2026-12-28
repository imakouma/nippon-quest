// @vitest-environment jsdom
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import ja from '../../content/i18n/ja.json';
import { createNewGame } from '../../src/core/state/newGame';
import { barberRows } from '../../src/scenes/overworld/menuEntries';
import { TownOverlay, type TownRow } from '../../src/ui/field/TownOverlay';
import { setDictionary } from '../../src/ui/i18n';

vi.mock('../../src/ui/PixelIcon', () => ({ PixelIcon: () => null }));

const rows: TownRow[] = [
  { key: 'look:hair:0', name: 'かみ：いま', tag: '✓', lines: [], action: null },
  { key: 'look:hair:1', name: 'かみ：あたらしい', lines: [], action: { label: '30Gで かえる', ok: true } },
];
afterEach(() => render(null, document.body));

it('色は色見本、形は画像で7項目を選べて、試着だけでは支払わない', async () => {
  setDictionary(ja);
  const game = createNewGame({ name: 'テスト', grade: 3 }, 1_000);
  const onAct = vi.fn();
  await act(() =>
    render(
      h(TownOverlay, {
        title: '床屋',
        icon: 'role-barber',
        gold: 30,
        rows: barberRows(game, () => 'hero.png', 30),
        empty: '',
        message: null,
        onAct,
        onClose: vi.fn(),
      }),
      document.body,
    ),
  );
  const groups = document.querySelectorAll('.nq-barber-options');
  expect(groups).toHaveLength(7);
  expect(document.querySelectorAll('.nq-barber-choice img')).toHaveLength(10);
  const choices = [...document.querySelectorAll<HTMLButtonElement>('.nq-barber-choice')];
  expect(choices.filter((button) => button.style.backgroundColor)).toHaveLength(33);
  await act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
  });
  expect(document.activeElement?.getAttribute('aria-label')).toBe('かみがた：ショート');
  await act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
  });
  expect(document.activeElement?.getAttribute('aria-label')).toBe('かみがた：ロング');
  await act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
  });
  expect(document.activeElement?.getAttribute('aria-label')).toBe('かみの いろ：くろ');
  for (const label of ['めの いろ：そらいろ', 'かおの かたち：ほっそり', 'ふくの いろ：こんいろ']) {
    const option = choices.find((button) => button.getAttribute('aria-label') === label)!;
    await act(() => option.click());
    expect(option.getAttribute('aria-current')).toBe('true');
    expect(document.querySelector('.nq-barber-name')?.textContent).toBe(label);
  }
  expect(onAct).not.toHaveBeenCalled();
  await act(() => document.querySelector<HTMLButtonElement>('.nq-barber-apply')!.click());
  expect(onAct).toHaveBeenCalledExactlyOnceWith('look:cloth:7');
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
