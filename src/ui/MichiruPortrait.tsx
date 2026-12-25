import { useEffect, useRef, useState } from 'preact/hooks';

export function MichiruPortrait({ className, fallback }: { className?: string; fallback?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let active = true;
    let dispose: (() => void) | undefined;
    const fallbackOnLoss = () => setReady(false);
    element.addEventListener('webglcontextlost', fallbackOnLoss);
    void import('../rendering/aomoriAvatar/michiruPortrait')
      .then(({ mountMichiruPortrait }) => {
        if (!active) return;
        dispose = mountMichiruPortrait(element);
        if (dispose) setReady(true);
      })
      .catch(() => {
        // Dialogue remains available if 3D cannot start.
      });
    return () => {
      active = false;
      element.removeEventListener('webglcontextlost', fallbackOnLoss);
      dispose?.();
    };
  }, []);

  return (
    <span class={className} aria-hidden="true" hidden={!ready && !fallback}>
      {!ready && fallback && <img src={fallback} alt="" draggable={false} />}
      <canvas ref={canvas} data-michiru-portrait hidden={!ready} />
    </span>
  );
}
