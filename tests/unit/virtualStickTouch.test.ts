// @vitest-environment jsdom
import { expect, it, vi } from 'vitest';
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { VirtualStick } from '../../src/ui/field/VirtualStick';

it('パッドのタッチ開始を、画面全体のタップ移動へ流さない', () => {
  const root = document.createElement('div');
  document.body.append(root);
  const windowTouch = vi.fn();
  window.addEventListener('touchstart', windowTouch);
  try {
    act(() => render(h(VirtualStick, { label: 'いどう', onDirection: vi.fn() }), root));
    root
      .querySelector('[role="group"]')!
      .dispatchEvent(new Event('touchstart', { bubbles: true, cancelable: true }));
    expect(windowTouch).not.toHaveBeenCalled();
    root.dispatchEvent(new Event('touchstart', { bubbles: true }));
    expect(windowTouch).toHaveBeenCalledTimes(1);
  } finally {
    window.removeEventListener('touchstart', windowTouch);
    act(() => render(null, root));
    root.remove();
  }
});

it('does not capture or move on a secondary pointer button', () => {
  Object.defineProperty(HTMLElement.prototype, 'onpointerdown', { configurable: true, value: null });
  const root = document.createElement('div');
  document.body.append(root);
  const onDirection = vi.fn();
  try {
    act(() => render(h(VirtualStick, { label: 'move', onDirection }), root));
    const stick = root.querySelector<HTMLDivElement>('[role="group"]')!;
    stick.setPointerCapture = vi.fn();
    const event = new MouseEvent('pointerdown', { button: 2, bubbles: true, cancelable: true });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    act(() => {
      stick.dispatchEvent(event);
    });
    expect(stick.setPointerCapture).not.toHaveBeenCalled();
    expect(onDirection).not.toHaveBeenCalled();
  } finally {
    act(() => render(null, root));
    root.remove();
  }
});

it('スティックの外周の短いタップを保持し、中央に戻すか中断すると消す', () => {
  for (const name of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
    Object.defineProperty(HTMLElement.prototype, 'on' + name, { configurable: true, value: null });
  }
  const root = document.createElement('div');
  const onStep = vi.fn();
  act(() => render(h(VirtualStick, { label: 'move', onDirection: vi.fn(), onStep }), root));
  const stick = root.querySelector<HTMLDivElement>('[role="group"]')!;
  stick.setPointerCapture = vi.fn();
  stick.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
  const send = (type: string, clientX = 80) => {
    const event = new MouseEvent(type, { bubbles: true, clientX, clientY: 50 });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    act(() => {
      stick.dispatchEvent(event);
    });
  };
  send('pointerdown');
  send('pointermove');
  send('pointerup');
  send('lostpointercapture');
  expect(onStep.mock.calls).toEqual([['right']]);
  send('pointerdown');
  send('pointermove', 50);
  send('pointerup');
  expect(onStep).toHaveBeenLastCalledWith(null);
  send('pointerdown');
  send('pointercancel');
  expect(onStep).toHaveBeenLastCalledWith(null);
  act(() => render(null, root));
});
