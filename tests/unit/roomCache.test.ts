import { expect, test, vi } from 'vitest';
import { walkTowns } from '../../src/shared/walkTowns';
import { HARU_APPEARANCE } from '../../src/shared/haruAppearance';
import { townPlan } from '../../experiments/aomori-3d/interior/plan';
import { RoomCache } from '../../experiments/aomori-3d/interior/roomCache';
import { roomView } from '../../experiments/aomori-3d/interior/view';

vi.mock('../../experiments/aomori-3d/interior/view', () => ({
  roomView: vi.fn(() => ({ warm: vi.fn(), lost: vi.fn(() => false), dispose: vi.fn() })),
}));

test.each(walkTowns)('%s の全玄関で近くの一室だけを準備し、入室と再入室で引き継ぐ', (town) => {
  const { homes } = townPlan(town);
  const cache = new RoomCache(homes);
  for (const h of homes) {
    vi.mocked(roomView).mockClear();
    cache.approach(h.approach.x, h.approach.z);
    cache.approach(h.approach.x, h.approach.z);
    expect(roomView).toHaveBeenCalledTimes(1);
    expect(vi.mocked(roomView).mock.calls[0]?.[0]).toBe(h);
    const view = cache.open(h);
    expect(view.warm).toHaveBeenCalledOnce();
    expect(cache.open(h)).toBe(view);
    cache.release();
    expect(view.dispose).toHaveBeenCalledOnce();
  }
});

test('画面を離れた場合や装備、建物、描画状態が変わった場合は前の室内を使わない', () => {
  const { homes } = townPlan('iwate');
  const [a, b] = homes;
  const cache = new RoomCache(homes);
  const first = cache.open(a!, HARU_APPEARANCE);
  expect(cache.open(a!, { ...HARU_APPEARANCE })).toBe(first);
  const changed = cache.open(a!, { ...HARU_APPEARANCE, equipment: { head: 'hat' } });
  expect(first.dispose).toHaveBeenCalledOnce();
  const other = cache.open(b!);
  expect(changed.dispose).toHaveBeenCalledOnce();
  vi.mocked(other.lost).mockReturnValue(true);
  const restored = cache.open(b!);
  expect(other.dispose).toHaveBeenCalledOnce();
  cache.approach(25, 35);
  expect(restored.dispose).toHaveBeenCalledOnce();
});

test('玄関の手前から準備し、少し離れても残し、遠ざかれば解放する', () => {
  const { homes } = townPlan('aomori');
  const cache = new RoomCache(homes);
  const shop = homes.find((h) => h.role === 'shop')!;
  const { x, z } = shop.approach;
  vi.mocked(roomView).mockClear();
  cache.approach(x, z + 3);
  expect(roomView).not.toHaveBeenCalled();
  cache.approach(x, z + 2);
  expect(roomView).toHaveBeenCalledOnce();
  cache.approach(x, z + 1);
  const view = cache.open(shop);
  expect(view.warm).toHaveBeenCalledOnce();
  cache.approach(x, z + 5);
  expect(view.dispose).not.toHaveBeenCalled();
  cache.approach(x, z + 6);
  expect(view.dispose).toHaveBeenCalledOnce();
});

test('先読み失敗時は毎フレーム繰り返さず、玄関を選んだときに再試行する', () => {
  const { homes } = townPlan('aomori');
  const cache = new RoomCache(homes);
  const shop = homes.find((h) => h.role === 'shop')!;
  vi.mocked(roomView)
    .mockClear()
    .mockImplementationOnce(() => {
      throw new Error('unavailable');
    });
  for (let i = 0; i < 5; i++) cache.approach(shop.approach.x, shop.approach.z);
  expect(roomView).toHaveBeenCalledOnce();
  expect(cache.open(shop)).toBeDefined();
  expect(roomView).toHaveBeenCalledTimes(2);
});
