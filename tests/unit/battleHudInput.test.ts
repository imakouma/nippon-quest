import { describe, expect, it, vi } from 'vitest';
import { HudStore, visibleBattleSkills, type SkillOption } from '../../src/ui/battle/store';
import { pickBattleHudOption } from '../../src/ui/battle/useBattleHudInput';

describe('バトルHUDの選択', () => {
  it('使えないコマンドでも案内用の処理は呼ぶ', () => {
    const action = vi.fn();
    const onDisabled = vi.fn();

    pickBattleHudOption({ disabled: true, action, onDisabled });

    expect(action).not.toHaveBeenCalled();
    expect(onDisabled).toHaveBeenCalledOnce();
  });

  it('使えるコマンドでは通常の処理だけを呼ぶ', () => {
    const action = vi.fn();
    const onDisabled = vi.fn();

    pickBattleHudOption({ disabled: false, action, onDisabled });

    expect(action).toHaveBeenCalledOnce();
    expect(onDisabled).not.toHaveBeenCalled();
  });
});

it('通常技とチャージ技の分類を同じ一覧で一度だけ行う', () => {
  const normalCost = vi.fn(() => 0);
  const chargeCost = vi.fn(() => 20);
  const normal: SkillOption = {
    key: 'hero:normal',
    id: 'normal',
    actorId: 'hero',
    name: '基本技',
    subject: 'sansu',
    gradeRange: [1, 1],
    element: 'none',
    stars: 1,
    have: 0,
    chargeGain: [0, 0],
    effect: 'damage',
    disabled: false,
    get cost() {
      return normalCost();
    },
  };
  const charge: SkillOption = {
    ...normal,
    key: 'hero:charge',
    disabled: true,
    get cost() {
      return chargeCost();
    },
  };
  normalCost.mockClear();
  const hud = new HudStore();
  hud.set({ menu: 'skills', skills: [charge, normal] });
  for (let cursor = 0; cursor < 20; cursor++) {
    hud.set({ cursor });
    const keys = () => visibleBattleSkills(hud.get()).map(({ key }) => key);
    expect(keys()).toEqual(['hero:normal']);
    expect(keys()).toEqual(['hero:normal']);
  }
  expect(normalCost).toHaveBeenCalledTimes(1);
  expect(chargeCost).toHaveBeenCalledTimes(1);
  hud.set({ chargeSkills: true });
  expect(visibleBattleSkills(hud.get()).map(({ key }) => key)).toEqual(['hero:charge']);
  expect(chargeCost).toHaveBeenCalledTimes(1);
  hud.set({ skills: [{ ...normal, key: 'hero:new', cost: 25 }] });
  expect(visibleBattleSkills(hud.get()).map(({ key }) => key)).toEqual(['hero:new']);
});
