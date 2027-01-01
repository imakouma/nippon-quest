import { describe, expect, it, vi } from 'vitest';
import type { BattleEvent } from '../../src/core/battle/types';
import { BattleEventAnimator, type BattleEventAnimationPort } from '../../src/scenes/battle/eventAnimator';
import { FAINTED_MONSTER_ALPHA, monsterHpAlpha } from '../../src/scenes/battle/monsterAnimation';

describe('たおれた仲間の表示', () => {
  it('生きている仲間は不透明、たおれた仲間は完全に見えない', () => {
    expect(monsterHpAlpha(10)).toBe(1);
    expect(monsterHpAlpha(1)).toBe(1);
    expect(monsterHpAlpha(0)).toBe(0);
    expect(FAINTED_MONSTER_ALPHA).toBe(0);
  });

  function koAnimator() {
    const hero = { y: 200, setData: vi.fn(), setTint: vi.fn(), getData: () => undefined };
    const partner = { y: 210, setTint: vi.fn(), getData: () => undefined };
    const tween = vi.fn().mockResolvedValue(undefined);
    const port = {
      state: () => ({ enemy: { id: 'enemy' }, ally: { hero: { id: 'hero' } } }),
      layout: () => ({ hero: { y: 200 }, partner: { y: 210 } }),
      sprites: {
        enemy: () => ({}),
        hero: () => hero,
        partner: () => partner,
        of: (id: string) => (id === 'hero' ? hero : partner),
        stopPose: vi.fn(),
        tween,
      },
      motion: { effects: () => ({}) },
      audio: { play: vi.fn() },
      clock: { wait: vi.fn() },
      hud: { swapPartner: vi.fn() },
    } as unknown as BattleEventAnimationPort;
    return { animator: new BattleEventAnimator(port), tween, hero, partner };
  }

  it('仲間が たおれたら 半透明ではなく 完全に消える', async () => {
    const { animator, tween, partner } = koAnimator();
    const event: BattleEvent = { t: 'ko', actionId: 'turn:1:action:0', side: 'ally', targetId: 'partner' };
    await animator.play(event);
    expect(tween).toHaveBeenCalledTimes(1);
    const config = tween.mock.calls[0]![0] as { targets: unknown; alpha: number };
    expect(config.targets).toBe(partner);
    expect(config.alpha).toBe(0);
  });

  it('主人公が たおれたときの表示は これまでどおり', async () => {
    const { animator, tween, hero } = koAnimator();
    const event: BattleEvent = { t: 'ko', actionId: 'turn:1:action:0', side: 'ally', targetId: 'hero' };
    await animator.play(event);
    expect(tween).toHaveBeenCalledTimes(1);
    const config = tween.mock.calls[0]![0] as { targets: unknown; alpha: number };
    expect(config.targets).toBe(hero);
    expect(config.alpha).toBe(0.7);
    expect(hero.setData).toHaveBeenCalledWith(
      'heroBattlePose',
      expect.objectContaining({ state: 'knockout' }),
    );
  });
});
