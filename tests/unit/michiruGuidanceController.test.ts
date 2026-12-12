import { expect, it, vi } from 'vitest';
import type Phaser from 'phaser';
import * as michiruRoute from '../../src/scenes/overworld/michiruRoute';
import {
  MichiruGuidanceController,
  targetInView,
} from '../../src/scenes/overworld/michiruGuidanceController';

it('目的地がカメラ内にあるときだけミチルの移動対象にする', () => {
  const view = { contains: (x: number, y: number) => x >= 0 && x < 160 && y >= 0 && y < 96 };
  expect(targetInView([9, 5], view, () => 0)).toBe(true);
  expect(targetInView([10, 5], view, () => 0)).toBe(false);
  expect(targetInView([9, 6], view, () => 0)).toBe(false);
  expect(targetInView(undefined, view, () => 0)).toBe(false);
  const controller = new MichiruGuidanceController(
    20,
    20,
    () => true,
    () => 0,
  );
  expect(controller.setViewTarget([10, 5], [0, 0], view)).toBe(false);
  expect(controller.viewChanged({ contains: () => true })).toBe(true);
  expect(controller.setViewTarget([10, 5], [0, 0], { contains: () => true })).toBe(true);
  expect(controller.viewChanged(view)).toBe(true);
});

it('目的地の隣へ進んで止まり、目的が消えれば追従に戻る', () => {
  const sprite = {
    x: 8,
    y: -6,
    setPosition(x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    },
    setFrame() {
      return this;
    },
    setData() {
      return this;
    },
    setDepth() {
      return this;
    },
  };
  const controller = new MichiruGuidanceController(
    8,
    8,
    () => true,
    () => 0,
  );
  controller.setTarget([3, 0], [0, 0]);
  for (let i = 0; i < 10; i++)
    controller.update(sprite as unknown as Phaser.GameObjects.Sprite, [0, 0], 100, 0);
  expect(sprite.x).toBe(40);
  expect(sprite.y).toBe(-6);
  expect(controller.update(sprite as unknown as Phaser.GameObjects.Sprite, [0, 0], 100, 0)).toBe(true);
  controller.setTarget(null, [0, 0]);
  expect(controller.update(sprite as unknown as Phaser.GameObjects.Sprite, [0, 0], 100, 0)).toBe(true);
  for (let i = 0; i < 10; i++)
    controller.update(sprite as unknown as Phaser.GameObjects.Sprite, [0, 0], 100, 0);
  expect(controller.update(sprite as unknown as Phaser.GameObjects.Sprite, [0, 0], 100, 0)).toBe(false);
});

it('移動途中で目的を変えたら、最後のマスに戻ってから新しい道を進む', () => {
  const sprite = {
    x: 8,
    y: -6,
    setPosition(x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    },
    setFrame() {
      return this;
    },
    setData() {
      return this;
    },
    setDepth() {
      return this;
    },
  };
  const controller = new MichiruGuidanceController(
    8,
    8,
    () => true,
    () => 0,
  );
  controller.setTarget([4, 0], [0, 0]);
  controller.update(sprite as unknown as Phaser.GameObjects.Sprite, [0, 0], 50, 0);
  expect(sprite.x).toBeGreaterThan(8);
  controller.setTarget([0, 4], [0, 0]);
  controller.update(sprite as unknown as Phaser.GameObjects.Sprite, [0, 0], 50, 0);
  expect(sprite.x).toBe(8);
  expect(sprite.y).toBe(-6);
});

it('目的地で待つ間、主人公の位置に向き直る', () => {
  let frame = -1;
  const sprite = {
    x: 8,
    y: -6,
    setPosition(x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    },
    setFrame(value: number) {
      frame = value;
      return this;
    },
    setData() {
      return this;
    },
    setDepth() {
      return this;
    },
  };
  const guide = new MichiruGuidanceController(
    8,
    8,
    () => true,
    () => 0,
  );
  guide.setTarget([3, 0], [0, 0]);
  for (let i = 0; i < 10; i++) guide.update(sprite as unknown as Phaser.GameObjects.Sprite, [0, 0], 100, 0);
  guide.update(sprite as unknown as Phaser.GameObjects.Sprite, [0, 0], 16, 0);
  expect(frame).toBe(3);
  guide.update(sprite as unknown as Phaser.GameObjects.Sprite, [2, 3], 16, 0);
  expect(frame).toBe(0);
});

it('矢印は段差を回り、道が閉じると次に歩けるマスを更新する', () => {
  const blocked = new Set(['1,1', '2,1']);
  const controller = new MichiruGuidanceController(
    5,
    3,
    (x, y) => !blocked.has(`${x},${y}`),
    () => 0,
  );
  expect(controller.arrowTarget([0, 1], [4, 1])).toEqual([0, 0]);
  blocked.add('0,0');
  expect(controller.arrowTarget([0, 1], [4, 1])).toEqual([0, 2]);
  blocked.add('0,2');
  expect(controller.arrowTarget([0, 1], [4, 1])).toBeNull();
});

it('案内経路の終点に着くと経路を探し直さずに目標を示す', () => {
  const findRoute = vi.spyOn(michiruRoute, 'findMichiruRoute');
  try {
    const controller = new MichiruGuidanceController(
      5,
      3,
      () => true,
      () => 0,
    );
    expect(controller.arrowTarget([0, 1], [4, 1])).toEqual([1, 1]);
    expect(findRoute).toHaveBeenCalledTimes(1);
    expect(controller.arrowTarget([3, 1], [4, 1])).toEqual([4, 1]);
    expect(controller.arrowTarget([3, 1], [4, 1])).toEqual([4, 1]);
    expect(findRoute).toHaveBeenCalledTimes(1);
    expect(controller.arrowTarget([3, 1], [0, 1])).toEqual([2, 1]);
    expect(findRoute).toHaveBeenCalledTimes(2);
  } finally {
    findRoute.mockRestore();
  }
});

it('斜めの矢印は角を安全に通れるときに表示し、道が閉じたら向きを更新する', () => {
  const blocked = new Set<string>();
  const controller = new MichiruGuidanceController(
    5,
    5,
    (x, y) => !blocked.has(`${x},${y}`),
    () => 0,
  );
  expect(controller.arrowTarget([0, 0], [4, 4])).toEqual([1, 1]);
  blocked.add('1,0');
  expect(controller.arrowTarget([0, 0], [4, 4])).toEqual([0, 1]);
});
