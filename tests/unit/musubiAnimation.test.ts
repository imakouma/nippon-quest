import { describe, expect, it, vi } from 'vitest';
import { BattleEventAnimator, type BattleEventAnimationPort } from '../../src/scenes/battle/eventAnimator';

describe('むすび玉の捕獲演出', () => {
  for (const itemId of ['common-musubi-dama', 'common-kizuna-musubi-dama']) {
    it.each([true, false])(
      '%sのとき、透明な敵を変形せず、揺れと結果音の間を保つ（' + itemId + '）',
      async (success) => {
        const order: (number | string)[] = [];
        const resolveBall = vi.fn(async (shakes: number, onWobble: () => void) => {
          order.push('wobble');
          for (let i = 0; i < shakes; i++) onWobble();
        });
        const port = {
          state: () => ({}),
          layout: () => ({}),
          sprites: { enemy: () => Object.freeze({}), hero: () => ({}) },
          motion: {
            effects: () => ({
              throwMusubiDama: () => order.push('throw'),
              resolveMusubiDama: resolveBall,
            }),
          },
          audio: { play: (name: string) => order.push(name) },
          clock: { wait: (ms: number) => order.push(ms) },
        } as unknown as BattleEventAnimationPort;
        const animator = new BattleEventAnimator(port);
        const actionId = 'turn:1:action:0';
        await animator.play({ t: 'itemUsed', actionId, itemId, targetId: 'enemy', side: 'enemy' });
        await animator.play({
          t: 'recruitAttempt',
          actionId,
          targetId: 'enemy',
          success,
          chance: 0.5,
          shakes: 2,
        });
        expect(order).toEqual([
          'select',
          'throw',
          260,
          'wobble',
          'select',
          'select',
          ...(success ? ['recruit'] : [260, 'miss', 294]),
          400,
        ]);
        await animator.play({ t: 'recruitAttempt', actionId, targetId: 'enemy', success, chance: 0.5 });
        expect(resolveBall).toHaveBeenCalledOnce();
        if (success) {
          await animator.play({ t: 'recruited', actionId, monsterId: 'enemy' });
          expect(order.at(-1)).toBe(640);
        }
      },
    );
  }
});
