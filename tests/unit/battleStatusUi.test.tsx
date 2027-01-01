// @vitest-environment jsdom
import { h } from 'preact';
import { render } from 'preact/compat';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AllyRow, EnemyWindow } from '../../src/ui/battle/BattleStatus';
import type { EnemyView } from '../../src/ui/battle/store';
import ja from '../../content/i18n/ja.json';
import { setDictionary } from '../../src/ui/i18n';

vi.mock('../../src/ui/PixelIcon', () => ({ PixelIcon: () => null }));

beforeEach(() => {
  setDictionary(ja);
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
  it('ボス印も状態変化もない敵に予備の名前欄を作らない', () => {
    render(h(EnemyWindow, { e: enemy(false) }), document.body);
    expect(document.body.childElementCount).toBe(0);
  });
  it('ボス印と状態変化を維持し、頭上のレベルとHPを二重に描かない', () => {
    render(h(EnemyWindow, { e: enemy(true) }), document.body);
    expect(document.querySelector('.nq-boss-tag')).not.toBeNull();
    expect(document.querySelector('[role=meter], .nq-foe-level')).toBeNull();
    expect(document.querySelector('.nq-foe')?.getAttribute('aria-label')).toBe('ワスレモノ');
    expect(document.querySelector('.nq-foe-name')).toBeNull();
    render(
      h(EnemyWindow, { e: { ...enemy(false), effects: [{ kind: 'defense', direction: 'down', turns: 2 }] } }),
      document.body,
    );
    expect(document.querySelector('.nq-boss-tag')).toBeNull();
    const defense = document.querySelector('[data-status-effect="defense"]');
    expect(defense?.textContent).toContain('2T');
    expect(defense?.querySelector('svg[data-direction="down"][aria-hidden="true"]')).not.toBeNull();
    expect(document.querySelector('[role=meter], .nq-foe-level')).toBeNull();
  });
});

it('味方の状態変化だけを残し、レベル・HP・教科強化アイコンを重複表示しない', () => {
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
        effects: [{ kind: 'attack', direction: 'up', turns: 3 }],
        front: true,
        passive: 'seikatsu',
      },
    }),
    host,
  );
  expect(host.querySelector('.nq-ally')?.getAttribute('aria-label')).toBe('リンゴロン');
  expect(host.textContent).not.toContain('リンゴロン');
  expect(host.querySelector('[data-status-effect]')?.textContent).toContain('3T');
  expect(host.querySelector('svg[data-direction="up"]')).not.toBeNull();
  expect(host.querySelector('.nq-ally-passive, .nq-ally-lv, .nq-ally-hp, [role=meter]')).toBeNull();
});
