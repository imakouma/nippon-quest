// @vitest-environment jsdom
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { TitleMenu } from '../../src/ui/title/TitleMenu';

vi.mock('../../src/ui/sfx', () => ({ playSfx: vi.fn() }));
Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() } });
afterEach(() => render(null, document.body));

function showMenu(onGoogle?: () => void) {
  act(() => {
    render(
      h(TitleMenu, {
        title: 'ウィズダム・マスターズ',
        titleEnglish: 'WISDOM MASTERS',
        tagline: '',
        items: [{ label: 'はじめから' }, { label: 'つづきから' }],
        googleLabel: 'Googleでログイン',
        googleDisabled: false,
        onGoogle,
        disabledNote: null,
        credit: '',
        onSelect: vi.fn(),
      }),
      document.body,
    );
  });
  return document.querySelector<HTMLButtonElement>('.nq-title-google');
}

it('keeps both game choices without a login prompt on guest-only hosts', () => {
  expect(showMenu()).toBeNull();
  expect(document.querySelectorAll('[role="menuitem"]')).toHaveLength(2);
});

it('keeps the account action on hosts with a login service', () => {
  const openAccount = vi.fn();
  showMenu(openAccount)?.click();
  expect(openAccount).toHaveBeenCalledOnce();
});
