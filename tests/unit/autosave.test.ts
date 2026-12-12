import { describe, expect, it, vi } from 'vitest';
import { AutosaveCoordinator } from '../../src/core/state/autosave';
import { createNewGame } from '../../src/core/state/newGame';
import type { GameState } from '../../src/core/state/schema';
import type { SlotId } from '../../src/core/state/slots';

const state = (gold: number) => {
  const value = createNewGame({ name: 'ハル', grade: 3 });
  value.player.gold = gold;
  return value;
};

describe('AutosaveCoordinator', () => {
  it('同じイベントループの保存要求を最新状態へまとめる', async () => {
    const calls: Array<[SlotId, GameState]> = [];
    const persist = vi.fn(async (slot: SlotId, value: GameState) => {
      calls.push([slot, value]);
    });
    const autosave = new AutosaveCoordinator(persist);
    await Promise.all([autosave.request(1, state(10)), autosave.request(1, state(20))]);
    expect(persist).toHaveBeenCalledTimes(1);
    expect(calls[0]?.[1].player.gold).toBe(20);
  });

  it('要求後に呼び出し元が状態を変更しても、要求時点の内容を保存する', async () => {
    const calls: GameState[] = [];
    const autosave = new AutosaveCoordinator(async (_slot, value) => {
      calls.push(value);
    });
    const requested = state(10);

    const pending = autosave.request(1, requested);
    requested.player.gold = 999;
    await pending;

    expect(calls[0]?.player.gold).toBe(10);
  });

  it('書き込み中の要求を後続の最新状態へまとめる', async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const calls: Array<[SlotId, GameState]> = [];
    const persist = vi.fn(async (slot: SlotId, value: GameState) => {
      calls.push([slot, value]);
      if (persist.mock.calls.length === 1) await gate;
    });
    const autosave = new AutosaveCoordinator(persist);
    const first = autosave.request(2, state(10));
    await vi.waitFor(() => expect(persist).toHaveBeenCalledTimes(1));
    const later = Promise.all([autosave.request(2, state(20)), autosave.request(2, state(30))]);
    release();
    await Promise.all([first, later]);
    expect(persist).toHaveBeenCalledTimes(2);
    expect(calls[1]?.[1].player.gold).toBe(30);
  });

  it('失敗を呼び出し元へ返し、その後の保存は再試行できる', async () => {
    const persist = vi.fn().mockRejectedValueOnce(new Error('disk')).mockResolvedValue(undefined);
    const autosave = new AutosaveCoordinator(persist);
    await expect(autosave.request(3, state(10))).rejects.toThrow('disk');
    await expect(autosave.request(3, state(20))).resolves.toBeUndefined();
  });

  it('後続の保存が成功していれば古い失敗を再試行しない', async () => {
    const persist = vi.fn().mockRejectedValueOnce(new Error('disk')).mockResolvedValue(undefined);
    const autosave = new AutosaveCoordinator(persist);
    await expect(autosave.request(1, state(10))).rejects.toThrow('disk');
    await autosave.request(1, state(20));
    await autosave.retryFailed(1);
    expect(persist.mock.calls.map(([slot, saved]) => [slot, saved.player.gold])).toEqual([
      [1, 10],
      [1, 20],
    ]);
  });

  it('新しい保存を待っている間は失敗した状態を再投入しない', async () => {
    let fail = () => {};
    const gate = new Promise<void>((_resolve, reject) => {
      fail = () => reject(new Error('disk'));
    });
    const persist = vi.fn().mockReturnValueOnce(gate).mockResolvedValue(undefined);
    const autosave = new AutosaveCoordinator(persist);
    const first = expect(autosave.request(1, state(10))).rejects.toThrow('disk');
    await vi.waitFor(() => expect(persist).toHaveBeenCalledTimes(1));
    const later = autosave.request(1, state(20));
    fail();
    await first;
    await autosave.retryFailed(1);
    await later;
    expect(persist.mock.calls.map(([, saved]) => saved.player.gold)).toEqual([10, 20]);
  });

  it('後続も失敗した場合は同じスロットの最新状態だけを再試行する', async () => {
    const persist = vi
      .fn()
      .mockRejectedValueOnce(new Error('disk'))
      .mockRejectedValueOnce(new Error('disk'))
      .mockResolvedValue(undefined);
    const autosave = new AutosaveCoordinator(persist);
    await expect(autosave.request(1, state(10))).rejects.toThrow('disk');
    await expect(autosave.request(1, state(20))).rejects.toThrow('disk');
    await autosave.request(2, state(99));
    await autosave.retryFailed(1);
    expect(persist.mock.calls.map(([slot, saved]) => [slot, saved.player.gold])).toEqual([
      [1, 10],
      [1, 20],
      [2, 99],
      [1, 20],
    ]);
  });
});
