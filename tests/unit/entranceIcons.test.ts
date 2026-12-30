import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildEntranceIcons,
  entranceIconDepth,
  entranceIconScale,
  INTER_PREFECTURE_ICON_SIZE,
  interPrefectureIconKey,
} from '../../src/rendering/overworld/entranceIcons';

afterEach(() => vi.unstubAllGlobals());

describe('フィールド入口の大きさ', () => {
  it('すべての町を2×2マス相当で表示する', () => {
    expect(entranceIconScale('aomori-town')).toBe(2);
    expect(entranceIconScale('iwate-town')).toBe(2);
  });

  it('町以外は1マスのままにし、明示値は優先する', () => {
    expect(entranceIconScale('aomori-dungeon')).toBe(1);
    expect(entranceIconScale('iwate-town', 3)).toBe(3);
  });

  it('町の入口マスでは主人公を手前、1マス奥では建物を手前にする', () => {
    const townDepth = entranceIconDepth('fld.icon.town', 10, 16);

    expect(townDepth).toBeLessThan(10 * 16 + 8);
    expect(townDepth).toBeGreaterThan(9 * 16 + 8);
    expect(entranceIconDepth('fld.icon.cave', 10, 16)).toBe(10 * 16);
  });
});

describe('県境・実在交通のフィールド入口', () => {
  it.each([
    ['県境門', { infrastructure: 'landBorder', travelMode: 'walk' }, 'gate'],
    ['橋', { infrastructure: 'bridge', travelMode: 'bicycle' }, 'bridge'],
    ['トンネル', { infrastructure: 'tunnel', travelMode: 'walk' }, 'tunnel'],
    ['鉄道', { infrastructure: 'tunnel', travelMode: 'rail' }, 'rail'],
    ['橋を渡る鉄道', { infrastructure: 'bridge', travelMode: 'rail' }, 'rail'],
    ['フェリー', { infrastructure: 'seaRoute', travelMode: 'ferry' }, 'ferry'],
  ] as const)('%s を種類と開閉状態が分かるテクスチャキーにする', (_label, link, kind) => {
    expect(interPrefectureIconKey(link, true)).toBe(`fld.interpref.${kind}.open`);
    expect(interPrefectureIconKey(link, false)).toBe(`fld.interpref.${kind}.closed`);
  });

  it('新青森駅だけは駅舎を使い、開閉状態も反映する', () => {
    const station = { infrastructure: 'tunnel', travelMode: 'rail', placeId: 'shin-aomori-station' } as const;
    expect(interPrefectureIconKey(station, true)).toBe('fld.station.shin-aomori.open');
    expect(interPrefectureIconKey(station, false)).toBe('fld.station.shin-aomori.closed');
  });

  it('5種類×開閉の10キーは重複せず、すべて1マスの16pxに対応する', () => {
    const links = [
      { infrastructure: 'landBorder', travelMode: 'walk' },
      { infrastructure: 'bridge', travelMode: 'bicycle' },
      { infrastructure: 'tunnel', travelMode: 'walk' },
      { infrastructure: 'tunnel', travelMode: 'rail' },
      { infrastructure: 'seaRoute', travelMode: 'ferry' },
    ] as const;
    const keys = links.flatMap((link) => [
      interPrefectureIconKey(link, true),
      interPrefectureIconKey(link, false),
    ]);

    expect(new Set(keys).size).toBe(10);
    expect(INTER_PREFECTURE_ICON_SIZE).toBe(16);
  });

  it('旧2D画像を描かずに、3Dの入口と移動の判定に必要なキーと大きさだけを登録する', () => {
    const getContext = vi.fn(() => ({ fillRect: vi.fn() }));
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext }) });
    const registered = new Map<string, number[]>();
    const textures = {
      exists: (key: string) => registered.has(key),
      emit: () => undefined,
      create: vi.fn((key: string, canvas: HTMLCanvasElement) => {
        registered.set(key, [canvas.width, canvas.height]);
        return { add: () => undefined };
      }),
    };

    buildEntranceIcons({ textures } as never);
    buildEntranceIcons({ textures } as never);

    expect(registered.get('fld.icon.town')).toEqual([32, 32]);
    expect(registered.get('fld.ship')).toEqual([32, 24]);
    for (const key of ['icon.cave', 'icon.castle', 'icon.port', 'pier.h', 'pier.v']) {
      expect(registered.get('fld.' + key), key).toEqual([16, 16]);
    }
    for (const state of ['open', 'closed']) {
      expect(registered.get('fld.station.shin-aomori.' + state)).toEqual([64, 32]);
      expect(registered.get('fld.gate.' + state)).toEqual([16, 16]);
      for (const kind of ['gate', 'bridge', 'tunnel', 'rail', 'ferry']) {
        expect(registered.get('fld.interpref.' + kind + '.' + state)).toEqual([16, 16]);
      }
    }
    expect(textures.create).toHaveBeenCalledTimes(21);
    expect(getContext).not.toHaveBeenCalled();
  });
});
