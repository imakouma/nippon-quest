// @vitest-environment jsdom

import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it, vi } from 'vitest';
import { playSfx } from '../../src/ui/sfx';
import { TYPE_MS, useTypewriter } from '../../src/ui/typewriter';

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
    await act(async () => vi.advanceTimersByTime(TYPE_MS));
    expect(container.textContent).toBe('1');
    await act(async () => container.querySelector('button')!.click());
    await act(async () => vi.advanceTimersByTime(TYPE_MS * 2));
    expect(container.textContent).toBe('3');
    expect(playSfx).not.toHaveBeenCalled();

    await act(async () => render(h(Probe, { line: 'かき' }), container));
    await act(async () => vi.advanceTimersByTime(TYPE_MS * 2));
    expect(container.textContent).toBe('2');
    expect(playSfx).toHaveBeenCalledExactlyOnceWith('blip');
  } finally {
    await act(async () => render(null, container));
    vi.useRealTimers();
  }
});
