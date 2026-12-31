import { describe, expect, it, vi } from 'vitest';
import { AomoriCrossing } from '../../src/scenes/overworld/aomoriCrossing';
import type { AomoriStage } from '../../src/scenes/overworld/aomori3d';

function stage() {
  return { context: { isContextLost: vi.fn(() => false) }, dispose: vi.fn() } as unknown as AomoriStage;
}

describe('青森の3Dマップの引き継ぎ', () => {
  it('同じゲームの両方向の出入口で一度ずつ受け取れる', () => {
    const crossing = new AomoriCrossing();
    const view = stage();
    for (const [from, to] of [
      ['aomori-field', 'aomori-town'],
      ['aomori-town', 'aomori-field'],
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

  it.each(['aomori-dungeon', 'iwate-field', 'aomori-field'])('対象外の %s では破棄する', (to) => {
    const crossing = new AomoriCrossing();
    const view = stage();
    crossing.prepare('aomori-field', to);
    expect(crossing.pending).toBe(false);
    crossing.leave(view);
    expect(view.dispose).toHaveBeenCalledOnce();
  });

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
