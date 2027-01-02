import { expect, it, vi } from 'vitest';
import { HudStore } from '../../src/ui/battle/store';

it('戦闘画面の解除後はカーソル移動を通知しない', () => {
  const store = new HudStore();
  const listener = vi.fn(() => store.get().cursor);
  const unsubscribe = store.subscribe(listener);
  store.set({ cursor: 1 });
  expect(listener).toHaveLastReturnedWith(1);
  unsubscribe();
  store.set({ cursor: 2 });
  expect(listener).toHaveBeenCalledOnce();
});
