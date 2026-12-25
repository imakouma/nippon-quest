import { describe, expect, it, vi } from 'vitest';
vi.mock('phaser', () => ({ default: {} }));
import { FieldInputController } from '../../src/scenes/overworld/fieldInput';

describe('移動キー設定', () => {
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

it.each(['SPACE', 'ENTER', 'Z'])('操作キー %s のリピートでは会話などを再度開始しない', (key) => {
  const handlers = new Map<string, (event: Pick<KeyboardEvent, 'repeat'>) => void>();
  const keyboard = {
    createCursorKeys: () => ({}),
    addKeys: () => ({}),
    on: (name: string, callback: (event: Pick<KeyboardEvent, 'repeat'>) => void) =>
      handlers.set(name, callback),
  };
  const scene = { input: { keyboard, on: vi.fn() } } as unknown as ConstructorParameters<
    typeof FieldInputController
  >[0];
  const onInteract = vi.fn();
  new FieldInputController(scene, {
    onInteract,
    onMenu: vi.fn(),
    onAreaMap: vi.fn(),
    canInteract: () => true,
    player: () => {
      throw new Error('keyboard interaction does not need a player sprite');
    },
    movementKeys: () => 'both',
  });
  const press = handlers.get(`keydown-${key}`)!;
  press({ repeat: false });
  press({ repeat: true });
  expect(onInteract).toHaveBeenCalledTimes(1);
  press({ repeat: false });
  expect(onInteract).toHaveBeenCalledTimes(2);
});
