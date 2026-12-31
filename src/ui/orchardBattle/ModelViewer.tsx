import { useEffect, useRef, useState } from 'preact/hooks';
import { show3dError } from '../require3d';
import { MonsterThumbnail } from './MonsterThumbnail';
import type { turntable } from '../../rendering/orchardBattle/turntable';
import ja from '../../../content/i18n/orchard-battle.json';

const front = -0.28;

export function ModelViewer({
  id,
  name,
  mode = 'picker',
  className,
}: {
  id: string;
  name?: string;
  mode?: 'picker' | 'dex' | 'card';
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<ReturnType<typeof turntable>>(undefined);
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState('');
  const yaw = useRef(front);
  const motion = useRef(0);
  const drag = useRef<{ id: number; x: number; angle: number }>();
  const draw = (angle: number) => {
    yaw.current = angle;
    if (canvas.current) canvas.current.dataset.yaw = angle.toFixed(3);
    viewer.current?.draw(angle);
  };
  const turn = (from: number, to: number, duration: number) => {
    cancelAnimationFrame(motion.current);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      draw(to);
      return;
    }
    draw(from);
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      draw(from + (to - from) * (1 - (1 - t) ** 3));
      if (t < 1) motion.current = requestAnimationFrame(step);
    };
    motion.current = requestAnimationFrame(step);
  };
  useEffect(() => {
    let disposed = false;
    const node = canvas.current!;
    const lost = (cause?: unknown) => {
      if (disposed) return;
      setReady('');
      if (mode !== 'picker') show3dError(cause);
    };
    node.addEventListener('webglcontextlost', lost);
    void import('../../rendering/orchardBattle/turntable')
      .then(({ turntable }) => {
        if (disposed) return;
        viewer.current = turntable(node);
        if (viewer.current) setEnabled(true);
        else lost();
      })
      .catch(lost);
    return () => {
      disposed = true;
      node.removeEventListener('webglcontextlost', lost);
      cancelAnimationFrame(motion.current);
      viewer.current?.dispose();
    };
  }, [mode]);
  useEffect(() => {
    if (!enabled) return;
    drag.current = undefined;
    cancelAnimationFrame(motion.current);
    if (viewer.current?.select(id)) {
      turn(-1.04, front, 690);
      setReady(id);
    } else {
      setReady('');
      if (mode !== 'picker') show3dError();
    }
  }, [enabled, id, mode]);
  const visible = ready === id;
  return (
    <>
      {!visible && mode === 'dex' && <MonsterThumbnail id={id} />}
      <canvas
        ref={canvas}
        width={mode === 'picker' ? 560 : 360}
        height={mode === 'picker' ? 368 : 360}
        class={mode === 'picker' ? 'picker-model' : className}
        data-model-id={visible ? id : undefined}
        aria-hidden={!name}
        role={name ? 'img' : undefined}
        aria-label={name}
        tabIndex={mode === 'dex' ? 0 : undefined}
        onKeyDown={(event) => {
          if (mode !== 'dex' || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
          event.preventDefault();
          event.stopPropagation();
          turn(yaw.current, yaw.current + ((event.key === 'ArrowLeft' ? -1 : 1) * Math.PI) / 4, 180);
        }}
        hidden={!visible}
        onPointerDown={(e) => {
          if (mode === 'card' || !e.isPrimary || e.button !== 0) return;
          cancelAnimationFrame(motion.current);
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: e.pointerId, x: e.clientX, angle: yaw.current };
        }}
        onPointerMove={(e) => {
          const start = drag.current;
          if (start?.id !== e.pointerId) return;
          draw(
            start.angle +
              (Math.PI * 2 * (e.clientX - start.x)) / e.currentTarget.getBoundingClientRect().width,
          );
        }}
        onLostPointerCapture={() => {
          drag.current = undefined;
        }}
      />
      {visible && mode === 'picker' && (
        <button
          class="picker-spin"
          type="button"
          onClick={() => turn(yaw.current, yaw.current + Math.PI / 2, 350)}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.1"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M8 5.5C4.1 6.3 2 8.2 2 10.9c0 3.2 4.6 5.8 10 5.8s10-2.6 10-5.8c0-2.7-2.4-4.7-6-5.4M8 13l4 3.7L8 20.5" />
          </svg>
          {ja.picker.turn}
        </button>
      )}
    </>
  );
}
