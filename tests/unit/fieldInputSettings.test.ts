import { describe, expect, it, vi } from 'vitest';
vi.mock('phaser', () => ({ default: {} }));
import { FieldInputController } from '../../src/scenes/overworld/fieldInput';

describe('移動キー設定', () => {
  it('同時押しは斜めになり、設定で無効なキーは方向を変えない', () => {
    const controller = Object.create(FieldInputController.prototype) as FieldInputController;
    let mode: 'both' | 'arrows' | 'wasd' = 'both';
    const off = { isDown: false };
    const on = { isDown: true };
    Object.assign(controller, {
      callbacks: { movementKeys: () => mode },
      cursors: { left: off, right: on, up: off, down: off },
      wasd: { W: on, A: off, S: off, D: off },
    });
    expect(controller.readDirection('down', false)).toBe('up-right');
    mode = 'arrows';
    expect(controller.readDirection('down', false)).toBe('right');
    mode = 'wasd';
    expect(controller.readDirection('down', false)).toBe('up');
  });

  it('斜めの短いタップは旋回後に1歩だけ歩き、入退出時に持ち越さない', () => {
    const controller = Object.create(FieldInputController.prototype) as FieldInputController;
    Object.assign(controller, {
      callbacks: { movementKeys: () => 'both' },
      scene: { input: { activePointer: { downElement: null } }, game: { canvas: {} } },
    });
    controller.setTouchDirection('up-right', true);
    expect(controller.readDirection('left', false)).toBe('up-right');
    expect(controller.readDirection('up', false)).toBe('up-right');
    // A wall may change the final axis. The scene consumes the tap once a step starts.
    controller.clearPendingStep();
    expect(controller.readDirection('up', false)).toBeNull();
    controller.setTouchDirection('down-right', true);
    expect(controller.readDirection('up', true)).toBeNull();
  });

  it('選択したキーだけで移動し、タッチ操作は常に使える', () => {
    let mode: 'both' | 'arrows' | 'wasd' = 'both';
    const key = (isDown = false) => ({ isDown });
    const controller = Object.create(FieldInputController.prototype) as FieldInputController;
    Object.assign(controller, {
      callbacks: { movementKeys: () => mode },
      cursors: { left: key(true), right: key(), up: key(), down: key() },
      wasd: { A: key(), D: key(true), W: key(), S: key() },
      touchDirection: null,
      scene: { input: { activePointer: { isDown: false } } },
    });
    expect(controller.readDirection('down', false)).toBe('left');
    mode = 'arrows';
    expect(controller.readDirection('down', false)).toBe('left');
    mode = 'wasd';
    expect(controller.readDirection('down', false)).toBe('right');
    controller.setTouchDirection('up');
    Object.assign(controller, { wasd: { A: key(), D: key(), W: key(), S: key() } });
    expect(controller.readDirection('down', false)).toBe('up');
  });
});

it.each(['SPACE', 'ENTER', 'Z', 'M', 'I'])('操作キー %s は新しい押下だけを一度受け付ける', (key) => {
  type KeyPress = Pick<KeyboardEvent, 'repeat' | 'defaultPrevented'>;
  const handlers = new Map<string, (event: KeyPress) => void>();
  const keyboard = {
    createCursorKeys: () => ({}),
    addKeys: () => ({}),
    on: (name: string, callback: (event: KeyPress) => void) => handlers.set(name, callback),
  };
  const scene = { input: { keyboard, on: vi.fn() } } as unknown as ConstructorParameters<
    typeof FieldInputController
  >[0];
  const onInteract = vi.fn();
  const onAreaMap = vi.fn();
  const onMenu = vi.fn();
  new FieldInputController(scene, {
    onInteract,
    onMenu,
    onAreaMap,
    canInteract: () => true,
    player: () => {
      throw new Error('keyboard interaction does not need a player sprite');
    },
    movementKeys: () => 'both',
  });
  const press = handlers.get(`keydown-${key}`)!;
  const action = key === 'M' ? onAreaMap : key === 'I' ? onMenu : onInteract;
  const first = { repeat: false, defaultPrevented: false };
  const second = { ...first };
  press(first);
  press({ ...first, repeat: true });
  press({ ...first, defaultPrevented: true });
  expect(action).toHaveBeenCalledTimes(1);
  press(second);
  press(first);
  press(second);
  expect(action).toHaveBeenCalledTimes(2);
});
