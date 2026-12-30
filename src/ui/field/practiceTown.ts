import town from '../../../maps/aomori-town.json';
import { createFieldRenderer } from '../../../experiments/aomori-3d/renderer';
import { Walk, Orbit } from '../../../experiments/aomori-3d/walk';
import { createAcceleratedContext } from '../../rendering/acceleratedCanvas';
import type { HeroAppearance } from '../../rendering/characters';
import { show3dError } from '../require3d';
import type { PracticeInput } from './SettingsPracticeField';

const facing = { up: 'north', down: 'south', left: 'west', right: 'east' } as const;
const collision = town.layers.find((layer) => layer.name === 'collision')!.data!;

/** Keep the rehearsal independent from the saved field and its doors, events and encounters. */
export function mountPracticeTown(
  canvas: HTMLCanvasElement,
  appearance: HeroAppearance,
  { direction, stepDirection }: PracticeInput,
) {
  const context = createAcceleratedContext(canvas, { alpha: false, antialias: true });
  if (!context) {
    show3dError();
    return;
  }
  const walk = new Walk(
    { x: 25, z: 35 },
    (_, { x, z }) => x >= 0 && z >= 0 && x < town.width && z < town.height && !collision[z * town.width + x],
    () => 0,
  );
  let view: ReturnType<typeof createFieldRenderer>;
  try {
    view = createFieldRenderer(canvas, context, new Orbit(), appearance, 'aomori');
  } catch (error) {
    context.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
  let frame = 0;
  let dirty = true;
  let last = 0;
  let width = 0;
  let height = 0;
  const next = () => {
    const input = direction.current ?? stepDirection.current;
    stepDirection.current = null;
    return input ? facing[input] : undefined;
  };
  const paint = (now: number) => {
    const dt = Math.min(now - last, 64);
    last = now;
    if (!document.hidden && canvas.clientWidth && canvas.clientHeight) {
      if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        dirty = true;
      }
      const before = walk.facing;
      const moving = walk.moving;
      walk.advance(dt, next);
      if (dirty || moving || walk.moving || before !== walk.facing) {
        // A software renderer can skip the last step. Retry until the resting pose is on screen.
        dirty = !view.frame(now, {
          ...walk.position(),
          facing: walk.facing,
          moving: walk.moving,
          phase: walk.phase,
        });
        if (!dirty) canvas.dataset.practiceTile = [walk.tile.x, walk.tile.z].join(',');
      }
    }
    frame = requestAnimationFrame(paint);
  };
  frame = requestAnimationFrame(paint);
  const lost = () => {
    cancelAnimationFrame(frame);
    show3dError();
  };
  canvas.addEventListener('webglcontextlost', lost);
  return () => {
    canvas.removeEventListener('webglcontextlost', lost);
    cancelAnimationFrame(frame);
    view.dispose();
  };
}
