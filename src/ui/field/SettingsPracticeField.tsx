import { useEffect, useRef } from 'preact/hooks';
import type { HeroAppearance } from '../../rendering/characters';
import type { WalkDirection } from '../../shared/walkDirection';
import { show3dError } from '../require3d';

export interface PracticeInput {
  direction: { current: WalkDirection | null };
  stepDirection: { current: WalkDirection | null };
}

export function SettingsPracticeField({
  appearance,
  direction,
  stepDirection,
}: PracticeInput & { appearance: HeroAppearance }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const target = canvas.current!;
    let closed = false;
    let dispose: (() => void) | undefined;
    void import('./practiceTown')
      .then(({ mountPracticeTown }) => {
        if (!closed) dispose = mountPracticeTown(target, appearance, { direction, stepDirection });
      })
      .catch((error: unknown) => {
        if (!closed) show3dError(error);
      });
    return () => {
      closed = true;
      dispose?.();
    };
  }, [appearance, direction, stepDirection]);
  return <canvas ref={canvas} aria-hidden="true" style={{ imageRendering: 'auto' }} />;
}
