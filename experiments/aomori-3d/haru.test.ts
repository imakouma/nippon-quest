import { Box3 } from 'three';
import { expect, test } from 'vitest';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';

test('ハルは幅約1マスのまま高さ2マスに収まり、歩行中も靴底が地面に接する', () => {
  const { root, animate } = createHaru();
  const bounds = new Box3().setFromObject(root, true);
  expect(bounds.max.x - bounds.min.x).toBeCloseTo(1, 1);
  expect(bounds.max.y).toBeLessThan(2);
  expect(bounds.min.y).toBeCloseTo(0, 4);
  for (let i = 0; i < 16; i++) {
    animate(0.1 + i * 0.02, (i * Math.PI) / 8, true);
    bounds.setFromObject(root, true);
    expect(Math.abs(bounds.min.y)).toBeLessThan(0.005);
  }
});
