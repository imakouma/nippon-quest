import { useEffect, useRef, useState } from 'preact/hooks';
import { show3dError } from './require3d';

export function MichiruPortrait({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let active = true;
    let dispose: (() => void) | undefined;
    const onLoss = (cause?: unknown) => {
      if (!active) return;
      setReady(false);
      show3dError(cause);
    };
    element.addEventListener('webglcontextlost', onLoss);
    void import('../rendering/aomoriAvatar/michiruPortrait')
      .then(({ mountMichiruPortrait }) => {
        if (!active) return;
        dispose = mountMichiruPortrait(element);
        if (dispose) setReady(true);
        else onLoss();
      })
      .catch(onLoss);
    return () => {
      active = false;
      element.removeEventListener('webglcontextlost', onLoss);
      dispose?.();
    };
  }, []);

  return (
    <span class={className} aria-hidden="true" hidden={!ready}>
      <canvas ref={canvas} data-michiru-portrait hidden={!ready} />
    </span>
  );
}
