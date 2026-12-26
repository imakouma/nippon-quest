// @vitest-environment jsdom
import { h, render } from 'preact';
import { act } from 'preact/test-utils';
import { expect, it, vi } from 'vitest';
import { FieldInputController } from '../../src/scenes/overworld/fieldInput';
import { DirectionPad } from '../../src/ui/field/DirectionPad';

vi.mock('phaser', () => ({ default: {} }));
vi.mock('../../src/ui/i18n', () => ({ t: (key: string) => key }));

function mountPad(props: Parameters<typeof DirectionPad>[0]) {
  for (const name of ['onpointerdown', 'onpointerup', 'onpointercancel', 'onlostpointercapture']) {
    Object.defineProperty(HTMLElement.prototype, name, { configurable: true, value: null });
  }
  const root = document.createElement('div');
  document.body.append(root);
  act(() => render(h(DirectionPad, props), root));
  const right = root.querySelector<HTMLButtonElement>('[aria-label="field.moveRight"]')!;
  right.setPointerCapture = vi.fn();
  const send = (type: string, button = 0) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, button, detail: 1 });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    act(() => {
      right.dispatchEvent(event);
    });
  };
  const dispose = () => {
    act(() => render(null, root));
    root.remove();
  };
  return { right, send, dispose };
}

it('押した方向へ移動し、指を離すかキャンセルすると停止する', () => {
  const onDirection = vi.fn();
  const { right, send, dispose } = mountPad({ onDirection });
  send('pointerdown', 2);
  expect(onDirection).not.toHaveBeenCalled();
  expect(right.setPointerCapture).not.toHaveBeenCalled();
  send('pointerdown');
  send('pointerup');
  send('pointerdown');
  send('pointercancel');
  expect(onDirection.mock.calls).toEqual([['right'], [null], ['right'], [null]]);
  dispose();
});

function fieldPad() {
  const scene = {
    input: { on: vi.fn(), activePointer: {} },
    game: { canvas: document.createElement('canvas') },
  } as unknown as ConstructorParameters<typeof FieldInputController>[0];
  const input = new FieldInputController(scene, {
    movementKeys: () => 'both',
    canInteract: () => false,
    player: vi.fn(),
    onInteract: vi.fn(),
    onMenu: vi.fn(),
    onAreaMap: vi.fn(),
  });
  const pad = mountPad({
    onDirection: (dir) => input.setTouchDirection(dir),
    onStep: (dir) => input.setTouchDirection(dir, true),
  });
  return { ...pad, input };
}

it('更新の合間の短いタップは、旋回したあとも1歩だけ進む', () => {
  const { send, input, dispose } = fieldPad();
  send('pointerdown');
  send('pointerup');
  send('lostpointercapture');
  expect(input.readDirection('up', false)).toBe('right');
  expect(input.readDirection('right', false)).toBe('right');
  expect(input.readDirection('right', false)).toBeNull();
  dispose();
});

it('長押しの歩行後は離したときに余分な1歩を足さない', () => {
  const { send, input, dispose } = fieldPad();
  send('pointerdown');
  expect(input.readDirection('right', false)).toBe('right');
  expect(input.readDirection('right', false)).toBe('right');
  send('pointerup');
  send('click');
  expect(input.readDirection('right', false)).toBeNull();
  dispose();
});

it.each(['pointercancel', 'lostpointercapture', 'unmount', 'lock'])(
  '%s で予約した歩行を取り消す',
  (event) => {
    const { send, input, dispose } = fieldPad();
    send('pointerdown');
    if (event === 'unmount') dispose();
    else if (event === 'lock') {
      send('pointerup');
      input.readDirection('right', true);
    } else send(event);
    expect(input.readDirection('right', false)).toBeNull();
    if (event !== 'unmount') dispose();
  },
);
