import { expect, it } from 'vitest';
import { BATTLE_POSE, HERO_BATTLE_SEQUENCES } from '../../src/rendering/characters';

it.each(Object.entries(HERO_BATTLE_SEQUENCES))(
  '戦闘の %s は有効な複数のポーズを順に使う',
  (_name, sequence) => {
    expect(new Set<number>(sequence).size).toBeGreaterThan(1);
    for (const pose of sequence) expect(Object.values(BATTLE_POSE)).toContain(pose);
  },
);

it('戦闘の攻撃、被弾、勝利は待機と区別できる動作を含む', () => {
  const { attack, idle, hurt, knockout, victory } = HERO_BATTLE_SEQUENCES;
  expect(attack).toContain(BATTLE_POSE.attack);
  expect(hurt).toContain(BATTLE_POSE.hurt);
  expect(knockout).toContain(BATTLE_POSE.hurt);
  expect(victory).toContain(BATTLE_POSE.victory);
  expect(idle).toEqual([BATTLE_POSE.idle, BATTLE_POSE.stepA, BATTLE_POSE.idle, BATTLE_POSE.stepB]);
});
