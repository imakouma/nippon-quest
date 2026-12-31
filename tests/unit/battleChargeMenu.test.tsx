// @vitest-environment jsdom
import { h } from 'preact';
import { render } from 'preact/compat';
import { act } from 'preact/test-utils';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import ja from '../../content/i18n/ja.json';
import { setDictionary } from '../../src/ui/i18n';
import { ChargeControl } from '../../src/ui/battle/ChargeControl';
import { OrchardGauges } from '../../src/ui/battle/OrchardHud';
import { BattleHud } from '../../src/ui/battle/BattleHud';
import { HudStore, type SkillOption } from '../../src/ui/battle/store';

vi.mock('../../src/ui/PixelIcon', () => ({ PixelIcon: () => null }));
vi.mock('../../src/ui/sfx', () => ({ playSfx: () => undefined }));
beforeAll(() => setDictionary(ja));
afterEach(() => render(null, document.body));

const skill = (id: string, cost: number, disabled = false): SkillOption => ({
  key: id,
  id,
  actorId: 'hero',
  name: id,
  subject: 'sansu',
  gradeRange: [1, 1],
  element: 'hino',
  stars: 1,
  cost,
  have: 0,
  chargeGain: [10, 40],
  effect: 'damage',
  disabled,
});

it('通常技とチャージ技を切り替え、ゲージ不足を防ぎ、表示中の技をキーボードで選ぶ', async () => {
  const store = new HudStore();
  const action = vi.fn();
  store.onAction = action;
  await act(() => {
    store.set({
      intro: false,
      menu: 'skills',
      skills: [skill('normal', 0), skill('charge', 50, true)],
      gauges: [{ subject: 'sansu', value: 0, max: 100, marks: [50], boosted: false }],
    });
    render(h(BattleHud, { store }), document.body);
  });
  expect(document.querySelector('[data-skill="normal"]')).not.toBeNull();
  expect(document.querySelector('[data-skill="charge"]')).toBeNull();
  const toggle = document.querySelector<HTMLButtonElement>('[data-charge-toggle]')!;
  expect(toggle).not.toBeNull();
  await act(() => toggle.click());
  expect(document.querySelector('[data-skill="normal"]')).toBeNull();
  expect(document.querySelector('[data-skill="charge"]')?.getAttribute('aria-disabled')).toBe('true');
  await act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z' }));
  });
  expect(action).not.toHaveBeenCalled();
  await act(() => store.set({ skills: [skill('normal', 0), skill('charge', 50)] }));
  await act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z' }));
  });
  expect(action).toHaveBeenLastCalledWith({ t: 'skill', key: 'charge' });
  await act(() => store.set({ menu: 'commands' }));
  await act(() => store.set({ menu: 'skills', cursor: 0 }));
  expect(document.querySelector('[data-skill="normal"]')).not.toBeNull();
  expect(document.querySelector('[data-skill="charge"]')).toBeNull();
});

it('チャージ技が未編成でも通常技へ戻れ、道具メニューをチャージ操作で覆わない', async () => {
  const store = new HudStore();
  const action = vi.fn();
  store.onAction = action;
  await act(() => {
    store.set({
      intro: false,
      menu: 'skills',
      skills: [skill('normal', 0)],
      gauges: [{ subject: 'sansu', value: 100, max: 100, marks: [], boosted: false }],
    });
    render(h(BattleHud, { store }), document.body);
  });
  await act(() => document.querySelector<HTMLButtonElement>('[data-charge-toggle]')!.click());
  expect(document.querySelectorAll('[data-skill]')).toHaveLength(0);
  expect(document.querySelector('.nq-menu-empty')).not.toBeNull();
  await act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'z' }));
  });
  expect(action).not.toHaveBeenCalled();
  await act(() => document.querySelector<HTMLButtonElement>('[data-charge-toggle]')!.click());
  expect(document.querySelector('[data-skill="normal"]')).not.toBeNull();
  await act(() => store.set({ menu: 'items' }));
  expect(document.querySelector('[data-charge-toggle]')).toBeNull();
});

it('教科の上昇補正と残量を横棒・数値・読み上げで一度だけ示す', () => {
  const store = new HudStore();
  store.set({
    menu: 'commands',
    commands: [{ kind: 'skill', disabled: false }],
    gauges: [
      { subject: 'kokugo', value: 100, max: 100, marks: [50], boosted: true },
      { subject: 'sansu', value: 50, max: 100, marks: [], boosted: false },
      { subject: 'seikatsu', value: 0, max: 100, marks: [], boosted: false },
    ],
  });
  render(h(ChargeControl, { store, s: store.get() }), document.body);
  const button = document.querySelector('[data-charge-toggle]')!;
  expect(button.querySelector('.nq-charge-frame, .nq-charge-bars, .nq-charge-subjects')).toBeNull();
  expect(button.querySelectorAll('.nq-orchard-gauge')).toHaveLength(3);
  expect(button.querySelector('[data-subject="kokugo"]')?.textContent).toContain('↑100');
  expect(button.querySelector('[data-subject="sansu"] b')?.textContent).toBe('50');
  const summary = document.getElementById(button.getAttribute('aria-describedby')!);
  expect(summary?.textContent).toBe(
    [ja.subjects.kokugo + ' 100/100', ja.subjects.sansu + ' 50/100', ja.subjects.seikatsu + ' 0/100'].join(
      '、',
    ),
  );
});

it('チャージ量を変えると各教科の横棒を独立して更新する', () => {
  const store = new HudStore();
  const update = (value: number) => {
    store.set({
      gauges: [
        { subject: 'kokugo', value: 100, max: 100, marks: [], boosted: false },
        { subject: 'sansu', value, max: 100, marks: [], boosted: false },
      ],
    });
    render(h(OrchardGauges, { gauges: store.get().gauges }), document.body);
    return Array.from(
      document.querySelectorAll<HTMLElement>('.nq-orchard-track > i'),
      (fill) => fill.style.width,
    );
  };
  expect(update(50)).toEqual(['100%', '50%']);
  expect(update(0)).toEqual(['100%', '0%']);
});

it('Qとタップで技詳細を開閉し、Escapeは先に詳細だけを閉じる', async () => {
  const store = new HudStore();
  const action = vi.fn();
  store.onAction = action;
  await act(() => {
    store.set({
      intro: false,
      menu: 'skills',
      skills: [skill('normal', 0), { ...skill('other', 0), chargeGain: [20, 20] }],
    });
    render(h(BattleHud, { store }), document.body);
  });
  const key = (key: string, repeat = false) =>
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key, repeat }));
    });
  expect(document.querySelector('#nq-skill-details')).toBeNull();
  expect(document.querySelector('.nq-opt-charge')).toBeNull();
  await key('q');
  expect(document.querySelector('#nq-skill-details .nq-opt-charge')?.textContent).toBe('10〜40チャージ');
  expect(document.querySelector('[data-skill] .nq-opt-charge')).toBeNull();
  await key('q', true);
  expect(store.get().skillDetails).toBe(true);
  await key('ArrowDown');
  expect(store.get().cursor).toBe(1);
  expect(document.querySelector('#nq-skill-details .nq-opt-charge')?.textContent).toBe('20チャージ');
  await key('Escape');
  expect(document.querySelector('.nq-opt-charge')).toBeNull();
  expect(store.get().skillDetails).toBe(false);
  expect(action).not.toHaveBeenCalled();
  await act(() => document.querySelector<HTMLButtonElement>('.nq-skill-details-toggle')!.click());
  expect(store.get().skillDetails).toBe(true);
  await key('Q');
  expect(store.get().skillDetails).toBe(false);
  await key('Escape');
  expect(action).toHaveBeenCalledWith({ t: 'back' });
  await act(() => store.set({ skillDetails: true, chargeSkills: true }));
  expect(store.get().skillDetails).toBe(false);
  await act(() => store.set({ skillDetails: true, menu: 'commands' }));
  expect(store.get().skillDetails).toBe(false);
});

it('残量が範囲外または最大量がゼロの教科も横棒の幅を枠内に収める', () => {
  const store = new HudStore();
  store.set({
    menu: 'skills',
    gauges: [
      { subject: 'kokugo', value: -10, max: 100, marks: [], boosted: false },
      { subject: 'sansu', value: 50, max: 100, marks: [], boosted: false },
      { subject: 'rika', value: 200, max: 100, marks: [], boosted: false },
      { subject: 'shakai', value: 20, max: 0, marks: [], boosted: false },
    ],
  });
  render(h(ChargeControl, { store, s: store.get() }), document.body);
  expect(document.querySelectorAll('[data-charge-subject]')).toHaveLength(0);
  const fills = [...document.querySelectorAll<HTMLElement>('.nq-orchard-track > i')];
  expect(fills.map((fill) => fill.style.width)).toEqual(['0%', '50%', '100%', '0%']);
});
