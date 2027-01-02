// @vitest-environment jsdom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { LandmarkCutin } from '../../src/ui/field/FieldUi';

vi.mock('../../src/ui/i18n', () => ({ t: (key: string) => key }));
vi.mock('../../src/rendering/collection/portrait', () => ({ showRelief: vi.fn() }));
afterEach(() => {
  render(null, document.body);
  vi.useRealTimers();
});

function mount() {
  vi.useFakeTimers();
  const done = vi.fn();
  act(() =>
    render(
      <LandmarkCutin
        name="橋"
        title="発見"
        kind="landmark"
        kindLabel="名所"
        image="bridge.png"
        onDone={done}
      />,
      document.body,
    ),
  );
  return done;
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function signalImage(type: 'load' | 'error') {
  act(() => {
    document.querySelector('img')!.dispatchEvent(new Event(type));
  });
}

it('発見した模型の読込後に表示時間を確保する', () => {
  const done = mount();
  advance(2300);
  expect(done).not.toHaveBeenCalled();
  signalImage('load');
  advance(2199);
  expect(done).not.toHaveBeenCalled();
  advance(1);
  expect(done).toHaveBeenCalledTimes(1);
});
it('画像失敗、早送り、タイムアウトが重複しても一度だけ終える', () => {
  const done = mount();
  signalImage('error');
  document.querySelector('button')!.click();
  advance(10000);
  expect(done).toHaveBeenCalledTimes(1);
});
it('応答が停止しても自動進行できる', () => {
  const done = mount();
  advance(10000);
  expect(done).toHaveBeenCalledTimes(1);
});
