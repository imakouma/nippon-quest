// @vitest-environment jsdom

import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it, vi } from 'vitest';
import { playSfx } from '../../src/ui/sfx';
import * as ruby from '../../src/ui/ruby';
import { TYPE_MS, TypedText, useTypewriter } from '../../src/ui/typewriter';

vi.mock('../../src/ui/sfx', () => ({ playSfx: vi.fn() }));

it('stops typing and playing blips after revealing an odd-length line', async () => {
  vi.useFakeTimers();
  const container = document.createElement('div');
  const Probe = ({ line }: { line: string }) => {
    const { n, complete } = useTypewriter(line, line);
    return h('button', { onClick: complete }, String(n));
  };

  try {
    await act(async () => render(h(Probe, { line: 'あいう' }), container));
    await act(async () => {
      await vi.advanceTimersByTime(TYPE_MS);
    });
    expect(container.textContent).toBe('1');
    await act(async () => container.querySelector('button')!.click());
    await act(async () => {
      await vi.advanceTimersByTime(TYPE_MS * 2);
    });
    expect(container.textContent).toBe('3');
    expect(playSfx).not.toHaveBeenCalled();

    await act(async () => render(h(Probe, { line: 'かき' }), container));
    await act(async () => {
      await vi.advanceTimersByTime(TYPE_MS * 2);
    });
    expect(container.textContent).toBe('2');
    expect(playSfx).toHaveBeenCalledExactlyOnceWith('blip');
  } finally {
    await act(async () => render(null, container));
    vi.useRealTimers();
  }
});

it('長い会話は表示速度を保ち、文字音だけを間引く', async () => {
  vi.useFakeTimers();
  vi.mocked(playSfx).mockClear();
  const container = document.createElement('div');
  const line = 'あいうえおかきくけこさしすせそたちつてと';
  const Probe = () => {
    const { segments, n } = useTypewriter(1, line);
    return h(TypedText, { segments, n });
  };
  try {
    await act(() => render(h(Probe, null), container));
    await act(() => {
      vi.advanceTimersByTime(TYPE_MS * line.length);
    });
    expect(container.textContent).toBe(line);
    expect(playSfx).toHaveBeenCalledTimes(4);
  } finally {
    await act(() => render(null, container));
    vi.useRealTimers();
  }
});

it('shares parsed ruby across ticks and updates the line when the kanji level changes', async () => {
  vi.useFakeTimers();
  const display = vi.spyOn(ruby, 'displayRuby');
  const container = document.createElement('div');
  const Probe = () => {
    const { segments, n, complete } = useTypewriter(1, '東西[とうざい]');
    return h('button', { onClick: complete }, h(TypedText, { segments, n }));
  };

  try {
    await act(async () => render(h(Probe, null), container));
    await act(async () => {
      await vi.advanceTimersByTime(TYPE_MS);
    });
    expect(container.textContent).toBe('東');
    expect(container.querySelector('ruby')).toBeNull();
    await act(async () => {
      await vi.advanceTimersByTime(TYPE_MS);
    });
    expect(container.querySelector('rt')?.textContent).toBe('とうざい');
    expect(display).toHaveBeenCalledTimes(1);

    ruby.setKanjiLevel({ grade: 1, table: { 東: 2, 西: 2 }, names: new Set() });
    await act(async () => render(h(Probe, null), container));
    await act(async () => {
      await vi.advanceTimersByTime(TYPE_MS * 2);
    });
    expect(container.textContent).toBe('とうざい');
    expect(container.querySelector('ruby')).toBeNull();
    expect(display).toHaveBeenCalledTimes(2);
  } finally {
    await act(async () => render(null, container));
    ruby.setKanjiLevel(null);
    display.mockRestore();
    vi.useRealTimers();
  }
});

it('reveals a supplementary kanji in one tick and adds ruby on the last base character', async () => {
  vi.useFakeTimers();
  vi.mocked(playSfx).mockClear();
  const container = document.createElement('div');
  const Probe = () => {
    const { segments, n, done } = useTypewriter(1, '𠮷野 東西[とうざい]');
    return h('p', { 'data-done': done }, h(TypedText, { segments, n }));
  };
  const tick = () =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(TYPE_MS);
    });
  try {
    await act(() => render(h(Probe, null), container));
    await tick();
    expect(container.textContent).toBe('𠮷');
    expect(playSfx).not.toHaveBeenCalled();
    await tick();
    expect(container.textContent).toBe('𠮷野');
    expect(playSfx).toHaveBeenCalledTimes(1);
    await tick();
    await tick();
    expect(container.textContent).toBe('𠮷野 東');
    expect(container.querySelector('rt')).toBeNull();
    await tick();
    expect(container.querySelector('rt')?.textContent).toBe('とうざい');
    expect(container.querySelector('p')?.dataset.done).toBe('true');
  } finally {
    await act(() => render(null, container));
    vi.useRealTimers();
  }
});
