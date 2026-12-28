import { EventEmitter } from 'node:events';
import type Phaser from 'phaser';
import { expect, it, vi } from 'vitest';
import { attachFieldBossModels } from '../../src/scenes/overworld/attachFieldBossModels';

const mocks = vi.hoisted(() => {
  class Image {
    active = true;
    visible = true;
    alpha = 1;
    depth = 0;
    data = new Map<string, unknown>();
    constructor(
      public x: number,
      public y: number,
    ) {}
    setOrigin() {
      return this;
    }
    setDisplaySize() {
      return this;
    }
    setPosition(x: number, y: number) {
      this.x = x;
      this.y = y;
      return this;
    }
    setAlpha(a: number) {
      this.alpha = a;
      return this;
    }
    setDepth(d: number) {
      this.depth = d;
      return this;
    }
    setVisible(v: boolean) {
      this.visible = v;
      return this;
    }
    setData(key: string, value: unknown) {
      this.data.set(key, value);
      return this;
    }
    destroy() {
      this.active = this.visible = false;
    }
  }
  const makePortrait = () => ({ feet: 0.8, draw: vi.fn(), dispose: vi.fn() });
  const painter = { size: 96, create: vi.fn(makePortrait), lost: () => false, dispose: vi.fn() };
  return { Image, painter };
});
vi.mock('phaser', () => ({
  default: {
    Scenes: {
      Events: {
        ADDED_TO_SCENE: 'added',
        REMOVED_FROM_SCENE: 'removed',
        POST_UPDATE: 'update',
        PRE_RENDER: 'before',
        RENDER: 'after',
        SHUTDOWN: 'shutdown',
      },
    },
    GameObjects: { Image: mocks.Image, Sprite: mocks.Image },
  },
}));
vi.mock('../../src/rendering/aomoriAvatar/fieldBossPortrait', () => ({
  createBossPortraitRenderer: () => mocks.painter,
}));

it('地図上の複数の主が元の俳優に追従し、遠方・差し替え・終了で描画資源を解放する', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  try {
    const events = new EventEmitter();
    const first = new mocks.Image(8, 7).setData('fieldBossId', 'first');
    const second = new mocks.Image(24, 7).setData('fieldBossId', 'second');
    const list = [first, second];
    const addImage = vi.fn((x, y) => new mocks.Image(x, y));
    const textures = {
      createCanvas: vi.fn((key: string) => ({ key, context: {}, refresh: vi.fn() })),
      remove: vi.fn(),
    };
    const player = { fieldPosition: { x: 1, y: 0, elevation: 0 } };
    const scene = {
      events,
      children: { list },
      game: { canvas: { dataset: { inputReady: 'true' } } },
      cameras: { main: { worldView: { width: 100, height: 100 } } },
      add: { image: addImage },
      textures,
    };
    let battle = false;
    attachFieldBossModels(scene as unknown as Phaser.Scene, player, 16, () => battle);
    events.emit('update', 40);
    await vi.dynamicImportSettled();
    events.emit('update', 80);
    const portraits = mocks.painter.create.mock.results.map(({ value }) => value);
    expect(portraits).toHaveLength(2);
    expect(portraits[0]!.draw.mock.lastCall?.[3]).toBe(Math.PI / 2);
    expect(textures.createCanvas.mock.calls[0]![0]).not.toBe(textures.createCanvas.mock.calls[1]![0]);
    first.setAlpha(0.4);
    events.emit('before');
    expect(first.visible).toBe(false);
    expect(addImage.mock.results[0]!.value.alpha).toBe(0.4);
    events.emit('after');
    expect(first.visible).toBe(true);
    battle = true;
    events.emit('update', 120);
    expect(portraits[0]!.draw).toHaveBeenCalledOnce();
    battle = false;
    first.destroy();
    events.emit('removed', first);
    const replacement = new mocks.Image(8, 7);
    events.emit('added', replacement);
    replacement.setData('fieldBossId', 'first');
    events.emit('update', 160);
    expect(portraits[0]!.dispose).toHaveBeenCalledOnce();
    expect(mocks.painter.create).toHaveBeenCalledTimes(3);
    player.fieldPosition.x = 100;
    events.emit('update', 200);
    expect(textures.remove).toHaveBeenCalledTimes(3);
    player.fieldPosition.x = 0;
    events.emit('update', 240);
    events.emit('shutdown');
    expect(textures.remove).toHaveBeenCalledTimes(5);
    expect(mocks.painter.dispose).toHaveBeenCalledOnce();
    expect(events.listenerCount('update')).toBe(0);
  } finally {
    vi.unstubAllGlobals();
  }
});
