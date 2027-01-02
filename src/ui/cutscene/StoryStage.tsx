import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import type { HeroAppearance } from '../../rendering/characters';
import type { createStoryStage, StoryCue } from '../../rendering/storyStage';
import { HARU_APPEARANCE } from '../../shared/haruAppearance';
import { show3dError } from '../require3d';

interface StageProps {
  appearance?: HeroAppearance;
  cue: StoryCue;
  shot?: string;
  beat?: number;
  className: string;
  onReady?: (ready: boolean) => void;
}

export function StoryStage({
  appearance = HARU_APPEARANCE,
  cue,
  shot,
  beat = 0,
  className,
  onReady,
}: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof createStoryStage>>(undefined);
  const current = useRef({ cue, shot, beat });
  useLayoutEffect(() => {
    current.current = { cue, shot, beat };
    stage.current?.cue(cue, shot, beat);
  }, [cue, shot, beat]);
  useEffect(() => {
    const node = canvas.current!;
    let closed = false;
    delete node.dataset.rendered;
    onReady?.(false);
    const fail = (cause?: unknown) => {
      if (!closed) show3dError(cause);
    };
    node.addEventListener('webglcontextlost', fail);
    void import('../../rendering/storyStage')
      .then(({ createStoryStage }) => {
        if (closed) return;
        const view = createStoryStage(node, appearance);
        if (!view) return fail();
        stage.current = view;
        const currentLine = current.current;
        view.cue(currentLine.cue, currentLine.shot, currentLine.beat);
        node.dataset.rendered = 'true';
        onReady?.(true);
      })
      .catch(fail);
    return () => {
      closed = true;
      node.removeEventListener('webglcontextlost', fail);
      stage.current?.dispose();
      stage.current = undefined;
    };
  }, [appearance, onReady]);
  return (
    <canvas
      class={`nq-story-stage ${className}${shot ? ' nq-stage-covers-field' : ''}`}
      data-shot={shot}
      aria-hidden="true"
      ref={canvas}
    />
  );
}
