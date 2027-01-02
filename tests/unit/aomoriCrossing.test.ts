import { describe, expect, it, vi } from 'vitest';
import { AomoriCrossing } from '../../src/scenes/overworld/aomoriCrossing';
import type { AomoriStage } from '../../src/scenes/overworld/aomori3d';
import { walkTowns } from '../../src/shared/walkTowns';

function stage() {
  return { context: { isContextLost: vi.fn(() => false) }, dispose: vi.fn() } as unknown as AomoriStage;
}

describe('全国の3Dマップの引き継ぎ', () => {
  it.each(walkTowns)('%s の両方向の出入口で一度ずつ受け取れる', (id) => {
    const crossing = new AomoriCrossing();
    const view = stage();
    for (const [from, to] of [
      [id + '-field', id + '-town'],
      [id + '-town', id + '-field'],
      [id + '-field', id + '-dungeon'],
      [id + '-dungeon', id + '-field'],
      [id + '-field', id + '-secret'],
      [id + '-secret', id + '-field'],
    ] as const) {
      crossing.prepare(from, to);
      expect(crossing.pending).toBe(true);
      crossing.leave(view);
      expect(crossing.take(to)).toBe(view);
      expect(crossing.pending).toBe(false);
      expect(crossing.take(to)).toBeUndefined();
    }
    expect(view.dispose).not.toHaveBeenCalled();
  });

  it.each(['aomori-enclave', 'iwate-secret', 'iwate-dungeon', 'iwate-field', 'iwate-town', 'aomori-field'])(
    '対象外の %s では破棄する',
    (to) => {
      const crossing = new AomoriCrossing();
      const view = stage();
      crossing.prepare('aomori-field', to);
      expect(crossing.pending).toBe(false);
      crossing.leave(view);
      expect(view.dispose).toHaveBeenCalledOnce();
    },
  );

  it('行き先変更やコンテキスト喪失時に古い画面を使わない', () => {
    for (const lost of [true, false]) {
      const crossing = new AomoriCrossing();
      const view = stage();
      crossing.prepare('aomori-town', 'aomori-field');
      crossing.leave(view);
      vi.mocked(view.context.isContextLost).mockReturnValue(lost);
      expect(crossing.take(lost ? 'aomori-field' : 'aomori-dungeon')).toBeUndefined();
      expect(view.dispose).toHaveBeenCalledOnce();
    }
  });

  it('到着処理が中断されても描画先を残さない', () => {
    vi.useFakeTimers();
    try {
      const crossing = new AomoriCrossing();
      const view = stage();
      crossing.prepare('aomori-town', 'aomori-field');
      crossing.leave(view);
      vi.advanceTimersByTime(10001);
      expect(crossing.take('aomori-field')).toBeUndefined();
      expect(view.dispose).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });
});
