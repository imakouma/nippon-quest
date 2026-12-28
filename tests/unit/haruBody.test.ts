import { Box3, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { createHaru } from '../../src/rendering/aomoriAvatar/haru';
import { HARU_APPEARANCE } from '../../src/shared/haruAppearance';

it('体型ごとに肩幅・すそ・背丈を変え、髪と顔の大きさは変えない', () => {
  const actor = createHaru();
  const head = actor.root.getObjectByName('head')!;
  const measure = () => {
    actor.root.updateMatrixWorld(true);
    const bounds = (name: string) => new Box3().setFromObject(actor.root.getObjectByName(name)!, true);
    return {
      headSize: bounds('head')
        .getSize(new Vector3())
        .toArray()
        .map((v) => v.toFixed(5)),
      eyes: head.getWorldPosition(new Vector3()).y,
      shoulders: actor.root.getObjectByName('leftElbow')!.parent!.getWorldPosition(new Vector3()).x,
      hem: bounds('coat').max.x,
      hand: bounds('leftElbow').max.x,
    };
  };
  const original = measure();
  const [slender, rounded, small] = [1, 2, 3].map((type) => {
    actor.setBodyType(type);
    const look = measure();
    expect(look.headSize).toEqual(original.headSize);
    expect(look.eyes).toBeCloseTo(original.eyes + actor.headOffset);
    expect(look.shoulders).toBeLessThan(original.shoulders);
    return look;
  });
  expect(slender!.hand).toBeLessThan(original.hand * 0.86);
  expect(slender!.hem).toBeLessThan(original.hem * 0.9);
  expect(rounded!.hem).toBeGreaterThan(original.hem * 1.1);
  expect(small!.eyes).toBeLessThan(original.eyes - 0.18);
  actor.setBodyType(0);
  expect(measure()).toEqual(original);
  actor.dispose();
});

it.each([0, 1, 2, 3])('体型 %i で選んだ髪型を保ち、足裏を地面に着けて歩ける', (bodyType) => {
  const actor = createHaru({ ...HARU_APPEARANCE, hairStyle: 4, hair: 8, bodyType });
  const { root } = actor;
  const sole = (side: string) => new Box3().setFromObject(root.getObjectByName(side + 'Ankle')!, true).min.y;
  if (bodyType === 3) expect(actor.headOffset).toBeLessThan(-0.18);
  const head = root.getObjectByName('head')!;
  const hair = head.children[2];
  for (let i = 0; i < 32; i++) {
    actor.animate(1 + i / 60, (Math.PI * i) / 16, true);
    root.updateMatrixWorld(true);
    const left = sole('left');
    const right = sole('right');
    expect(Math.abs(Math.min(left, right))).toBeLessThan(0.005);
    if (i === 0) expect(left).toBeGreaterThan(0.05);
    if (i === 16) expect(right).toBeGreaterThan(0.05);
  }
  actor.setBodyType((bodyType + 1) % 4);
  expect(head.children[2]).toBe(hair);
  actor.dispose();
});
