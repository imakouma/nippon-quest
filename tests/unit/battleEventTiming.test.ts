import { expect, it, vi } from 'vitest';
import { BattleEventAnimator, type BattleEventAnimationPort } from '../../src/scenes/battle/eventAnimator';

it('非表示のカメラがなくても会心・形態変化・敗北の表示と効果音を順に進める', async () => {
  const order: (string | number)[] = [];
  const enemy = { setTexture: (key: string) => order.push(key) };
  const popup = vi.fn();
  const port = {
    state: () => ({ enemy: { id: 'enemy' } }),
    layout: () => ({}),
    enemyDefinition: () => ({}),
    sprites: {
      enemy: () => enemy,
      hero: () => ({}),
      anchor: () => ({ x: 80, y: 90 }),
      monsterTexture: (_def: unknown, _element: string, suffix: string) => 'enemy' + suffix,
    },
    motion: { effects: () => ({}) },
    hud: {
      popup,
      currentEnemy: () => ({ hp: 10 }),
      patchEnemy: ({ hp, element }: { hp?: number; element?: string }) => order.push(hp ?? element!),
    },
    clock: { wait: (ms: number) => order.push(ms) },
    audio: {
      play: (name: string) => order.push(name),
      finish: (name: string) => order.push(name),
    },
  } as unknown as BattleEventAnimationPort;

  const animator = new BattleEventAnimator(port);
  const actionId = 'turn:1:action:0';
  await animator.play({
    t: 'damage',
    actionId,
    side: 'enemy',
    targetId: 'enemy',
    amount: 7,
    critical: true,
    elementMult: 1,
    weakness: false,
    scoreBand: null,
    comboMult: 1,
  });
  expect(popup).toHaveBeenCalledExactlyOnceWith(80, 90, '7', 'crit');
  await animator.play({ t: 'bossPhase', actionId, phaseIndex: 1, element: 'mizu' });
  await animator.play({ t: 'defeat', actionId });
  expect(order).toEqual(['crit', 3, 294, 300, 'crit', 294, 'enemy.p1', 'mizu', 240, 'defeat', 900]);
});
