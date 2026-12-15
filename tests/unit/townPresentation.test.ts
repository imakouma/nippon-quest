import type Phaser from 'phaser';
import { describe, expect, it, vi } from 'vitest';
import { TOWN_FARM_TILE } from '../../src/rendering/overworld/townView';
import {
  prepareNearbyTown,
  presentTownLayers,
  takeTownLayers,
} from '../../src/scenes/overworld/townPresentation';

vi.mock('../../src/rendering/overworld/townTreeArt', () => ({ buildTownTreeTexture: vi.fn() }));
vi.mock('../../src/rendering/overworld/townViewArt', () => ({
  buildTownViewTexture: vi.fn(),
  TOWN_VIEW_TEXTURE: 'town-view',
}));

function fixture(decor: number[], canAttach = true) {
  const background = decor.map(() => 1);
  const layer = (data: number[]) => ({ data: [data.map((index) => ({ index }))] });
  const raw = { background: layer(background), decor: layer(decor) };
  const base = {
    width: decor.length,
    height: 1,
    tileWidth: 16,
    tileHeight: 16,
    getLayer: (name: keyof typeof raw) => raw[name],
  };
  const copies: {
    data: number[][];
    layers: { name: string }[];
    addTilesetImage: ReturnType<typeof vi.fn>;
    createLayer: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
  }[] = [];
  const tilemap = vi.fn(({ key, data }: { key?: string; data: number[][] }) => {
    if (key) return base;
    const copy = {
      tileWidth: 16,
      tileHeight: 16,
      data,
      layers: [{ name: '' }],
      addTilesetImage: vi.fn(() => (canAttach ? {} : null)),
      createLayer: vi.fn(() => ({})),
      destroy: vi.fn(),
    };
    copies.push(copy);
    return copy;
  });
  const get = vi.fn<(key: string) => unknown>(() => raw);
  const image = { setOrigin: vi.fn().mockReturnThis(), setDepth: vi.fn() };
  const shadows = {
    setDepth: vi.fn().mockReturnThis(),
    fillStyle: vi.fn().mockReturnThis(),
    fillEllipse: vi.fn(),
  };
  const add = { image: vi.fn(() => image), graphics: () => shadows };
  const once = vi.fn();
  const scene = {
    cache: { tilemap: { get } },
    make: { tilemap },
    add,
    events: { once },
  } as unknown as Phaser.Scene;
  return { scene, raw, copies, tilemap, get, add, once, image, shadows };
}

describe('町の表示準備', () => {
  it('町に入る前に表示用地図を一度準備し、入口で描画物だけを追加する', () => {
    const { scene, copies, tilemap, add, image, shadows, raw, once } = fixture([32, 31]);
    prepareNearbyTown(scene, 'aomori-town');
    prepareNearbyTown(scene, 'aomori-town');
    expect(tilemap).toHaveBeenCalledTimes(3);
    expect(copies.map((copy) => copy.layers[0]!.name)).toEqual(['town-view', 'town-decor']);
    expect(copies[0]!.data[0]![1]).toBe(TOWN_FARM_TILE);
    expect(copies[1]!.data).toEqual([[-1, 31]]);
    expect(raw.decor.data[0]![0]!.index).toBe(32);
    expect(copies[0]!.createLayer).not.toHaveBeenCalled();
    expect(add.image).not.toHaveBeenCalled();
    const town = takeTownLayers(scene, 'aomori-town');
    expect(tilemap).toHaveBeenCalledTimes(3);
    expect(presentTownLayers(scene, town)).toBe(true);
    expect(copies[0]!.createLayer).toHaveBeenCalledWith(0, {}, 0, 0);
    expect(copies[1]!.createLayer).toHaveBeenCalledWith(0, {}, 0, 0);
    expect(add.image).toHaveBeenCalledWith(8, 15, 'town-tree-round');
    expect(image.setOrigin).toHaveBeenCalledWith(0.5, 1);
    expect(image.setDepth).toHaveBeenCalledWith(8);
    expect(shadows.fillEllipse).toHaveBeenCalledWith(8, 15, 8, 2);
    for (const [name, close] of once.mock.calls) {
      expect(name).toBe('shutdown');
      close();
    }
    expect(copies.every((copy) => copy.destroy.mock.calls.length === 1)).toBe(true);
    takeTownLayers(scene, 'aomori-town');
    expect(tilemap).toHaveBeenCalledTimes(6);
  });

  it('町で再開する場合はその場で準備し、木のない町や描画できない装飾は元のレイヤーを使う', () => {
    for (const { scene, copies, add } of [fixture([31]), fixture([32], false)]) {
      expect(presentTownLayers(scene, takeTownLayers(scene, 'aomori-town'))).toBe(false);
      expect(add.image).not.toHaveBeenCalled();
      if (copies.length === 2) expect(copies[1]!.destroy).toHaveBeenCalledOnce();
    }
  });

  it('先読みに失敗してもフィールドを開始でき、町の入口で再試行する', () => {
    const { scene, tilemap } = fixture([32]);
    tilemap.mockImplementationOnce(() => {
      throw new Error('invalid town data');
    });
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      prepareNearbyTown(scene, 'aomori-town');
      expect(warning).toHaveBeenCalledOnce();
      expect(presentTownLayers(scene, takeTownLayers(scene, 'aomori-town'))).toBe(true);
    } finally {
      warning.mockRestore();
    }
  });

  it('未読込・別の町・更新された地図には以前の先読みを適用しない', () => {
    const { scene, get, tilemap } = fixture([32]);
    get.mockReturnValueOnce(undefined);
    prepareNearbyTown(scene, 'aomori-town');
    expect(tilemap).not.toHaveBeenCalled();
    prepareNearbyTown(scene, 'aomori-town');
    takeTownLayers(scene, 'iwate-town');
    expect(tilemap).toHaveBeenCalledWith({ key: 'iwate-town' });
    get.mockReturnValue({});
    takeTownLayers(scene, 'aomori-town');
    expect(tilemap.mock.calls.filter(([args]) => args.key === 'aomori-town')).toHaveLength(2);
  });
});
