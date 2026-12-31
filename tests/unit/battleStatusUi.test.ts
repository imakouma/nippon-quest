// @vitest-environment jsdom
import { h } from 'preact';
import { render } from 'preact/compat';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Status } from '../../src/ui/orchardBattle/Status';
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

describe('戦闘モデルの頭上のHP', () => {
  it.each([false, true])('通常敵・ボスで名前・Lv・属性・HPを同じ形式で表示する（ボス %s）', (boss) => {
    render(h(Status, { actor: enemy(boss), side: 'enemy' }), document.body);
    expect(document.body.textContent).toContain('ワスレモノ');
    expect(document.querySelector('.level')?.textContent).toContain('5');
    expect(document.querySelector('[role=img]')?.getAttribute('aria-label')).toBe('ミズ');
    expect(document.body.textContent).not.toContain('ミズ');
    expect(document.querySelector('[role=meter]')?.getAttribute('aria-valuenow')).toBe('155');
    expect(document.querySelector('[role=meter]')?.getAttribute('aria-label')).toBe('ワスレモノ HP');
    render(h(Status, { actor: { ...enemy(boss), element: 'hino' }, side: 'enemy' }), document.body);
    expect(document.querySelector('[role=img]')?.getAttribute('aria-label')).toBe('ヒノ');
  });
});
