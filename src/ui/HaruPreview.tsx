import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { HeroAppearance } from '../rendering/characters';
import type { createPortrait } from '../rendering/aomoriAvatar/portrait';
import { t } from './i18n';
import { show3dError } from './require3d';
import './haruPreview.css';

interface PreviewProps {
  appearance: HeroAppearance;
  barber?: boolean;
  onCuts?: (images: string[]) => void;
  onEyes?: (images: string[]) => void;
  onFaces?: (images: string[]) => void;
  onBodies?: (images: string[]) => void;
}

export function HaruPreview({ appearance, barber, onCuts, onEyes, onFaces, onBodies }: PreviewProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const portrait = useRef<ReturnType<typeof createPortrait>>(undefined);
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  const drag = useRef<number>();
  useEffect(() => {
    let closed = false;
    const view = canvas.current!;
    if (!window.WebGL2RenderingContext) {
      show3dError();
      return;
    }
    void import('../rendering/aomoriAvatar/portrait')
      .then(({ createPortrait }) => {
        if (closed) return;
        portrait.current = createPortrait(view, barber);
        if (portrait.current) setReady(true);
        else show3dError();
      })
      .catch((error: unknown) => {
        if (!closed) show3dError(error);
      });
    return () => {
      closed = true;
      portrait.current?.dispose();
      portrait.current = undefined;
    };
  }, [barber]);
  useLayoutEffect(() => {
    if (!ready || !portrait.current) return;
    try {
      portrait.current.set(appearance, {
        hairStyle: onCuts,
        eyes: onEyes,
        faceShape: onFaces,
        bodyType: onBodies,
      });
      setShown(true);
    } catch {
      portrait.current.dispose();
      portrait.current = undefined;
      setShown(false);
      setReady(false);
      onCuts?.([]);
      onEyes?.([]);
      onFaces?.([]);
      onBodies?.([]);
      show3dError();
    }
  }, [ready, appearance, onCuts, onEyes, onFaces, onBodies]);

  return (
    <div class="nq-haru-preview">
      {!shown && <progress aria-label={t('newGame.lookPreview')} />}
      <canvas
        ref={canvas}
        hidden={!shown}
        width={480}
        height={500}
        role="img"
        aria-label={t('newGame.lookPreview')}
        data-hair-style={appearance.hairStyle ?? 0}
        data-eyes={appearance.eyes ?? 0}
        data-face-shape={appearance.faceShape ?? 0}
        data-body-type={appearance.bodyType ?? 0}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = event.clientX;
        }}
        onPointerMove={(event) => {
          if (drag.current === undefined) return;
          portrait.current?.rotate((event.clientX - drag.current) * 0.022);
          drag.current = event.clientX;
        }}
        onLostPointerCapture={() => (drag.current = undefined)}
      />
    </div>
  );
}
