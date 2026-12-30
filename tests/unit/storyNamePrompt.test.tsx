// @vitest-environment jsdom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { StoryNamePrompt } from '../../src/ui/cutscene/StoryNamePrompt';

afterEach(() => {
  render(null, document.body);
  document.body.replaceChildren();
  vi.useRealTimers();
});

it('名前入力直後に決定へ移ったら、初期フォーカスが遅れても名前に戻らない', async () => {
  vi.useFakeTimers();
  const onDecide = vi.fn();
  await act(() => render(<StoryNamePrompt onDecide={onDecide} />, document.body));
  const input = document.querySelector('input')!;
  input.focus();
  await act(() => {
    input.value = 'ハル';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const decide = document.querySelector('button')!;
  decide.focus();
  vi.advanceTimersToNextFrame();
  expect(document.activeElement).toBe(decide);
  decide.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', bubbles: true, cancelable: true }));
  expect(onDecide).toHaveBeenCalledExactlyOnceWith('ハル');
});
