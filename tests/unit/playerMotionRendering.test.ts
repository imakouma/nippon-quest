import { expect, it } from 'vitest';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';
import { DIRS } from '../../src/rendering/characters';
import { PlayerLocomotionController } from '../../src/scenes/overworld/playerLocomotionController';
import { WALK_DELTA } from '../../src/shared/walkDirection';

it.each(DIRS)('%s 向きの足運びと接地を透明な歩行コマなしで3Dへ渡す', (direction) => {
  const anchor = { setPosition() {}, setData() {}, setDepth() {} };
  const from = { x: 2, y: 3 };
  const [dx, dy] = WALK_DELTA[direction];
  const to = { x: from.x + dx, y: from.y + dy };
  const controller = new PlayerLocomotionController(anchor as never, 16, direction, from);
  expect(controller.heading).toBeCloseTo(Math.atan2(dx, dy));
  expect(controller.walkPhase).toBe(0);
  controller.dispatch({ type: 'step', direction, from, to });
  controller.advance(80);
  expect(controller.fieldPosition).toMatchObject({ x: from.x + dx / 2, y: from.y + dy / 2 });
  expect(controller.walkPhase).toBeCloseTo(Math.PI / 2);
  controller.advance(80);
  expect(controller.fieldPosition).toMatchObject(to);
  expect(controller.walkPhase).toBeCloseTo(Math.PI);
  expect(controller.moving).toBe(false);
});

it('歩行中に左右の腕を交互に振り、同色の上着は腕と一緒に回転しない', () => {
  const chest = 'ibaraki-meisan-natto';
  const actor = createHaru({ hair: 0, skin: 3, cloth: 0, equipment: { chest } });
  const coat = actor.root.getObjectByName(chest)!;
  const resting = coat.quaternion.clone();
  const swing = (phase: number) => {
    actor.animate(1, phase, true);
    expect(coat.quaternion.equals(resting)).toBe(true);
    const arm = (side: string) => actor.root.getObjectByName(side + 'Elbow')!.parent!.rotation.x;
    return arm('left') - arm('right');
  };
  expect(swing(Math.PI / 2)).toBeGreaterThan(0);
  expect(swing(-Math.PI / 2)).toBeLessThan(0);
  actor.dispose();
});
