// @vitest-environment jsdom
import { h } from 'preact';
import { render } from 'preact/compat';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AllyRow, EnemyWindow } from '../../src/ui/battle/BattleStatus';
import type { EnemyView } from '../../src/ui/battle/store';
import { setDictionary } from '../../src/ui/i18n';

vi.mock('../../src/ui/PixelIcon', () => ({ PixelIcon: () => null }));

beforeEach(() => {
  setDictionary({
    elements: { mizu: 'ミズ', hino: 'ヒノ' },
    battle: {
      boss: '強[つよ]い ワスレモノ',
      hp: 'HP',
      lv: 'Lv',
    },
  });
});

afterEach(() => {
  render(null, document.body);
  document.body.replaceChildren();
});

const enemy = (isBoss: boolean): EnemyView => ({
  name: 'ワスレモノ',
  level: 5,
  hp: 155,
  maxHp: 155,
  element: 'mizu',
  weaknessRevealed: false,
  isBoss,
  defMult: 1,
  effects: [],
});

describe('EnemyWindow', () => {
  it('ボスも通常敵と同じ名前・Lv・HP表記で表示する', () => {
    const normalHost = document.createElement('div');
    const bossHost = document.createElement('div');

    render(h(EnemyWindow, { e: enemy(false) }), normalHost);
    render(h(EnemyWindow, { e: enemy(true) }), bossHost);

    expect(normalHost.textContent).toContain('ワスレモノ');
    expect(normalHost.textContent).toContain('Lv 5');
    expect(normalHost.querySelector('[role=img]')?.getAttribute('aria-label')).toBe('ミズ');
    expect(normalHost.textContent).not.toContain('ミズ');
    render(h(EnemyWindow, { e: { ...enemy(false), element: 'hino' } }), normalHost);
    expect(normalHost.querySelector('[role=img]')?.getAttribute('aria-label')).toBe('ヒノ');
    render(h(EnemyWindow, { e: enemy(false) }), normalHost);
    expect(normalHost.textContent).toContain('155/155');
    expect(bossHost.querySelector('.nq-foe-heading')?.innerHTML).toBe(
      normalHost.querySelector('.nq-foe-heading')?.innerHTML,
    );
    expect(bossHost.querySelector('[role=meter]')?.getAttribute('aria-valuenow')).toBe('155');
    expect(bossHost.querySelector('.nq-boss-tag')).not.toBeNull();
    expect(normalHost.querySelector('.nq-boss-tag')).toBeNull();
  });
});

it('味方のレベルの右に教科強化アイコンを重複表示しない', () => {
  const host = document.createElement('div');
  render(
    h(AllyRow, {
      a: {
        id: 'ringoron',
        name: 'リンゴロン',
        level: 1,
        hp: 16,
        maxHp: 16,
        element: 'mori',
        isHero: false,
        defMult: 1,
        effects: [],
        front: true,
        passive: 'seikatsu',
      },
      active: true,
    }),
    host,
  );
  expect(host.textContent).toContain('リンゴロン');
  expect(host.querySelector('.nq-ally-passive')).toBeNull();
});
